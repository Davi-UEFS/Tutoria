# Bancos locais e testes Playwright

## Organização

Todos os bancos de teste usam PostgreSQL 18. Newman e Playwright têm instâncias, redes Compose, bancos e APIs separados, permitindo rodar as duas suítes junto do desenvolvimento.

| Uso | Gerenciador / projeto | Banco | Porta PostgreSQL no host | Perfil Spring | Porta API | Persistência |
| --- | --- | --- | --- | --- | --- | --- |
| Desenvolvimento | `backend/docker-compose.yml` / `backend` | `tutoria` | 5433 | padrão ou `dev` | 8080 | volume `backend_postgres_data` |
| IT | Testcontainers + `@ServiceConnection` | `test` (padrão do Testcontainers) | aleatória | `test` | sem servidor HTTP externo no IT atual | descartado ao encerrar o contexto |
| API / Newman | `postman-tests/docker-compose.api.yml` / `tutoria-api-tests` | `tutoria_api` | 5434 | `api` | 8081 | `tmpfs` |
| Playwright | `e2e/docker-compose.e2e.yml` / `tutoria-playwright` | `tutoria_playwright` | 5435 | `e2e` | 8082 | `tmpfs` |

Os novos bancos e APIs escutam somente em `127.0.0.1`. Os perfis `api` e `e2e` importam configurações fictícias de serviços externos de `application-test-support.properties` e desabilitam o Docker Compose automático do Spring. Isso evita que o Spring descubra o Compose de desenvolvimento e forneça uma conexão com aquele banco (veja a [documentação de serviços de desenvolvimento do Spring Boot](https://docs.spring.io/spring-boot/reference/features/dev-services.html)). Os ITs também desabilitam essa descoberta e mantêm o `@ServiceConnection` do Testcontainers.

Os perfis definem URLs JDBC locais explícitas, sem interpolar `DATABASE_URL`. Não use variáveis `SPRING_DATASOURCE_*`, argumentos de linha de comando de datasource nem múltiplos perfis simultâneos para sobrescrever essas configurações. Execute cada backend com um único perfil de teste. Os valores fictícios não simulam respostas de Brevo/R2: testes que enviem emails ou arquivos precisarão de mocks próprios.

Flyway e a política de criação do schema foram preservados: Flyway desligado e Hibernate com `ddl-auto=update`.

## Inventário observado em 26/11/2026

- `tutoria-db`: ativo, PostgreSQL 18, porta 5433, bancos `tutoria` e `postgres` (administrativo), volume persistente `backend_postgres_data`.
- `tutoria-db-e2e`: parado, PostgreSQL 18, porta configurada 5434, banco antigo `tutoria_e2e`, `tmpfs`. Pertencia ao projeto Compose `postman-tests`, do caminho antigo `/home/davi/Documents/Java/Tutoria/`. É o ambiente que o Newman reutilizava.
- `postgres-schema-audit`: parado, PostgreSQL 18.6, porta configurada 55432 e volume anônimo. Container auxiliar sem vínculo Compose; finalidade exata não confirmada. Não faz parte dos runners atuais.
- Três volumes anônimos presentes; um está vinculado ao container de auditoria. A origem dos demais não foi confirmada; não são referenciados pelos Composes atuais de teste.
- Nenhum container de Testcontainers estava presente no momento do inventário; ele é criado durante os ITs.

Nenhum desses containers antigos ou volumes foi removido. O novo projeto `tutoria-api-tests` não adota o container antigo `tutoria-db-e2e`. Se o antigo for iniciado, ele disputa a porta 5434 com o novo banco Newman. Deixe-o parado; a eventual remoção deve ser feita pelo nome exato, após confirmar que não é mais necessário. Não use `docker system prune` para esta reorganização.

## IT e Newman

Os ITs continuam independentes, a partir de `backend/`:

```bash
./mvnw test
./mvnw test-compile failsafe:integration-test failsafe:verify -Dit.test=TutoriaApplicationIT
```

Para Newman, siga o [README de testes de API](../postman-tests/README.md). O CI já usa o novo perfil `api`.

## Instalação do Playwright

Pré-requisitos: Linux com Docker Compose v2+, Java 21 e Node 22+. O Maven Wrapper do backend deve estar executável. As dependências e o lockfile do Playwright ficam nesta pasta, separados do frontend.

Na raiz do repositório:

```bash
npm ci --prefix frontend
npm ci --prefix e2e
```

Dentro de `e2e/`, instale o navegador:

```bash
npx playwright install chromium
```

Se faltarem bibliotecas do sistema, use `npx playwright install --with-deps chromium` (pode exigir privilégios de administrador). O CI usa essa opção.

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

Os cenários ficam em `tests/*.spec.ts`; os endereços locais são compartilhados por `support/ambiente.ts`. O cenário inicial cria um tutor exclusivo pelo helper, consulta seu perfil e faz login pela interface. Ele verifica o carregamento real das turmas na API `8082`, incluindo autenticação e CORS, sem operações de email ou R2.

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

## Validação do runner Playwright

- Verificação de tipos (`npm run check`) e listagem do cenário passaram.
- O cenário de login e carregamento das turmas passou no Chromium com backend e banco reais.
- Falha de inicialização, porta ocupada e segunda execução simultânea foram verificadas; o runner devolveu erro e liberou seus recursos.
- Interrupções por `SIGINT` e `SIGTERM` encerraram os servidores e removeram o banco e o lock.
- O workflow passou no `actionlint`; sua execução no GitHub depende do próximo PR ou disparo manual.

O helper de usuário tem uma inconsistência preexistente: inverte `email` e `matricula` na resposta. O cenário consulta `/api/usuarios/me` com o token do helper para obter o email persistido antes de fazer login. Essa implementação do backend não foi alterada nesta etapa.

## Validação da reorganização dos bancos (etapa anterior)

- `./mvnw test`: 537 testes passaram.
- IT `TutoriaApplicationIT`: passou; Testcontainers usou seu próprio PostgreSQL na porta aleatória 32769 nesta execução.
- Ambos os bancos e backends de teste subiram simultaneamente, com readiness `UP` e URLs JDBC distintas.
- Um usuário criado pelo helper da API Newman foi encontrado somente em `tutoria_api`, não em `tutoria_playwright`.
- Encerrar o Compose Playwright manteve o Newman disponível.
- Newman: 9 coleções, 212 requisições e 348 assertivas, sem falhas e sem requisições para a API de desenvolvimento. `tutoria-avaliacao` e `tutoria-chamada` ainda não contêm assertivas; sucesso de execução dessas duas não comprova cobertura funcional.
- Recursos criados para validar esta alteração foram encerrados/removidos; containers e volumes preexistentes foram preservados.
