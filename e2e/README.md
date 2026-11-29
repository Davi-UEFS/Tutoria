# Bancos locais e testes Playwright

## Organização

Todos os bancos de teste usam PostgreSQL 18. Newman e Playwright têm instâncias, redes Compose, bancos e APIs separados, permitindo rodar as duas suítes junto do desenvolvimento.

| Uso | Gerenciador / projeto | Banco | Porta PostgreSQL no host | Perfil Spring | Porta API | Persistência |
| --- | --- | --- | --- | --- | --- | --- |
| Desenvolvimento | `backend/docker-compose.yml` / `backend` | `tutoria` | 5433 | padrão ou `dev` | 8080 | volume `backend_postgres_data` |
| IT | Testcontainers + `@ServiceConnection` | `test` (padrão do Testcontainers) | aleatória | `test` | sem servidor HTTP externo no IT atual | descartado ao encerrar o contexto |
| API / Newman | `postman-tests/docker-compose.api.yml` / `tutoria-api-tests` | `tutoria_api` | 5434 | `api` | 8081 | `tmpfs` |
| Playwright | `e2e/docker-compose.e2e.yml` / `tutoria-playwright` | `tutoria_playwright` | 5435 | `e2e` | 8082 | `tmpfs` |

Os novos bancos e APIs escutam somente em `127.0.0.1`. Os perfis `api` e `e2e` importam configurações fictícias de serviços externos de `application-test-support.properties` e desabilitam o Docker Compose automático do Spring. Isso evita que o Spring descubra o Compose de desenvolvimento e forneça uma conexão com aquele banco. Os ITs também desabilitam essa descoberta e mantêm o `@ServiceConnection` do Testcontainers.

Os perfis definem URLs JDBC locais explícitas, sem interpolar `DATABASE_URL`. Não use variáveis `SPRING_DATASOURCE_*`, argumentos de linha de comando de datasource nem múltiplos perfis simultâneos para sobrescrever essas configurações. Execute cada backend com um único perfil de teste. Os valores fictícios não simulam respostas de Brevo/R2: testes que enviem emails ou arquivos precisarão de mocks próprios.

Flyway e a política de criação do schema foram preservados: Flyway desligado e Hibernate com `ddl-auto=update`.

## IT e Newman

Os ITs continuam independentes, a partir de `backend/`:

```bash
./mvnw test
./mvnw test-compile failsafe:integration-test failsafe:verify -Dit.test=TutoriaApplicationIT
```

Para Newman, siga o [README de testes de API](../postman-tests/README.md). O CI já usa o novo perfil `api`.

## Execução

Na raiz:

```bash
npm test --prefix e2e
```

O comando faz o ciclo completo:

1. Recusa outra execução simultânea e verifica se as portas `5435`, `8082` e `5174` estão livres.
2. Recria somente o Compose `tutoria-playwright` e aguarda o PostgreSQL ficar saudável.
3. Inicia o backend com perfil `e2e` e o frontend apontando para `http://127.0.0.1:8082`.
4. Aguarda o readiness da API e a página de login do frontend antes de executar os testes.
5. Encerra os servidores e remove o banco e2e ao terminar, inclusive em falhas ou interrupção com Ctrl+C.

A espera e o encerramento dos servidores usam o [`webServer` do Playwright](https://playwright.dev/docs/test-webserver), com `reuseExistingServer: false`. Os limites de inicialização são de 180 segundos para o backend e 60 segundos para o frontend. O banco deve ser gerenciado pelo runner; não suba os servidores manualmente para executar a suíte.

Dentro de `e2e/`, também é possível executar:

```bash
npm run test:headed
npm run test:ui
npm test -- --grep "tutor faz login"
npm run test:list
npm run check
npm run report
```

`test:headed` e `test:ui` mantêm o mesmo ciclo de preparação e limpeza. No modo UI, ele termina ao fechar o runner. `test:list` apenas lista os cenários, sem subir o ambiente; `check` verifica os tipos e `report` abre o relatório da última execução.

Não execute `npx playwright test` diretamente: isso pula a preparação e a limpeza do banco feitas por `scripts/run.mjs`.

## Cenários, logs e CI

Os cenários ficam em `tests/*.spec.ts`; os endereços locais são compartilhados por `support/ambiente.ts`. O smoke prepara administrador, tutor e aluno exclusivos, cria um modelo e uma turma pelas APIs normais e inscreve o aluno. Depois consulta o perfil e faz login como tutor pela interface, conferindo o carregamento real da turma preparada na API `8082`, incluindo autenticação e CORS, sem operações de e-mail ou R2.

Cada novo cenário deve preparar seus próprios dados. Não limpe o banco inteiro entre testes: outros workers podem estar usando a mesma instância. O banco começa vazio a cada execução completa, e o `DataInitializer` adiciona os dados iniciais do perfil `e2e`.

- Logs dos servidores: `.logs/backend.log` e `.logs/frontend.log`.
- Relatório HTML: `playwright-report/`.
- Traces e capturas em falhas: `test-results/`.

Esses arquivos são ignorados pelo Git. O workflow `playwright-ci.yaml` executa o mesmo `npm test` em PRs com mudanças no backend, frontend, e2e ou no próprio workflow; também aceita execução manual. No CI há um worker, uma nova tentativa em falhas e upload do relatório e dos logs.

Se o processo for encerrado à força (`SIGKILL` ou queda da máquina), confira se ainda há backend/frontend e2e em execução e encerre somente esses processos. Depois, na raiz:

```bash
docker compose -f e2e/docker-compose.e2e.yml down
rm -rf e2e/.runner-lock
```

Faça essa recuperação somente após confirmar que não há suíte e2e ativa. O `tmpfs` perde os dados ao parar o container. Os comandos não removem o banco de desenvolvimento nem o Newman.

## Helpers de preparação

Os helpers TypeScript ficam em `support/`; não fazem parte do código da SPA e usam somente o ambiente e2e definido em `ambiente.ts`.

| Módulo | Funções |
| --- | --- |
| `usuarios.ts` | `criarUsuario(request, perfil)`, atalhos `criarAluno`/`criarTutor`/`criarAdmin`, `buscarMeuPerfil` e `autorizacao` para os headers de cada chamada. |
| `autenticacao.ts` | `fazerLogin(page, usuario)` pela interface, `autenticarPorApi` para preparo e `criarContextoAutenticado` para uma sessão de navegador isolada. |
| `cenarios.ts` | `criarDadosModelo` para preencher formulários, `criarModelo`, `criarTurma`, `inscreverAluno` e `criarFotoLocal`. |

`criarAdmin` chama `POST /api/test-support/admin`: não recebe corpo e retorna HTTP 200 com `UsuarioTestDTO`, incluindo credenciais e token de uma conta nova, ativa, sem foto e com matrícula nula. Esse endpoint acompanha os perfis `dev`, `api` e `e2e` do controller existente. Não envia e-mail.

Exemplo de preparo, também usado pelo smoke:

```ts
import { criarAdmin, criarAluno, criarTutor } from '../support/usuarios.js';
import { criarModelo, criarTurma, inscreverAluno } from '../support/cenarios.js';
import { fazerLogin } from '../support/autenticacao.js';

const admin = await criarAdmin(request);
const tutor = await criarTutor(request);
const aluno = await criarAluno(request);
const modelo = await criarModelo(request, admin);
const turma = await criarTurma(request, tutor, modelo);
await inscreverAluno(request, aluno, turma.codigoConvite);
await fazerLogin(page, tutor);
```

Os usuários são criados pelos endpoints test-support; modelo, turma e inscrição usam as APIs normais com a identidade indicada. O modelo padrão tem um critério de peso 100 e os cinco níveis de rubrica. A turma tem período de 15 dias antes/depois da data de execução, carga de 60 horas, pesos 50/25/25 e auto/pares habilitados. `criarDadosModelo`, `criarModelo` e `criarTurma` aceitam alterações explícitas dos dados padrão; nomes e códigos são exclusivos por chamada.

`fazerLogin` espera uma página sem sessão e só atende login válido; casos de rejeição devem manipular o formulário diretamente. `criarContextoAutenticado(browser, request, usuario, opcoes?)` faz login real pela API e inicia um novo contexto com a sessão em `storageState`. As opções permitem, por exemplo, configurar viewport móvel. A sessão não é reinserida após logout. Quem cria o contexto deve fechá-lo em `finally`:

```ts
import { criarContextoAutenticado } from '../support/autenticacao.js';

const contexto = await criarContextoAutenticado(browser, request, aluno);
try {
  const paginaAluno = await contexto.newPage();
  await paginaAluno.goto('/aluno/turmas');
} finally {
  await contexto.close();
}
```

Para selecionar uma imagem local em formulário, use `await page.locator('input[type="file"]').setInputFiles(criarFotoLocal())`. O PNG de 1×1 é gerado a partir de bytes em memória e não acessa R2. Nenhum helper executa limpeza global do banco ou registra tokens em log.

Exclusão de usuário e preparo de contas inativas ficam pendentes de definição do fluxo correto. `DELETE /api/usuarios/me` não deve ser usado como representação da exclusão do sistema nem como preparo desses cenários. O helper de desativação foi removido; os demais helpers preparam contas ativas.

