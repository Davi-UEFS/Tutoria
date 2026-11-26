# AGENTS.md

## Visão geral
**Tutoria** é um web-app (projeto de Engenharia de Software, UEFS) que ajuda tutores a avaliar sessões de PBL (Problem Based Learning). Há três perfis de usuário: **tutor**, **aluno** e **administrador (colegiado)**.

Stack: Java 21 com Spring Boot 4 (Maven) + React 19 com Vite e TypeScript + PostgreSQL.
Deploys: frontend na Vercel, API no Render, banco no Neon. Swagger da API em `/swagger-ui/index.html`.

## Estrutura do repositório
- `backend/` — API Spring Boot. Pacote base: `com.Wonderwall.tutoria`
    - `controller/` (HTTP) · `service/` (regras de negócio) · `repository/` (Spring Data JPA)
    - `entity/` · `dto/` · `mapper/` (MapStruct) · `config/` · `exception/` · `util/`
    - `src/main/resources/db/migration/` — migrations Flyway (V1 a V5)
    - Testes em `src/test/java`, espelhando os pacotes (`controller`, `service`, `mapper`, `security`)
- `frontend/` — SPA React organizada **por feature**
    - `src/feature/<dominio>/{components,pages,services}` — domínios: `alunos`, `auth`, `landing`, `modelos`, `problemas`, `sessoes`, `turmas`, `tutores`, `users`
    - `src/shared/` — componentes, `services/api.ts` (instância do axios) e utilitários reutilizáveis
    - `src/mocks/` — MSW (handlers de API para os testes)
    - `src/app/` — `App.tsx` e `theme.ts` (tema MUI)
- `e2e/` — pacote isolado do Playwright, runner, cenários e Compose exclusivo (veja `e2e/README.md`)
- `postman-tests/` — testes de API com Postman/Newman: `collections/` (uma coleção por controller que for testar)
- `.github/workflows/` — CI/CD (veja abaixo)

## Comandos
Backend (em `backend/`; use sempre o wrapper `./mvnw`, não `mvn`):
- Rodar: `./mvnw spring-boot:run` (sobe o Postgres sozinho via `backend/docker-compose.yml`, porta 5433; precisa de Docker)
- Testes unitários: `./mvnw test`
- Integração (Testcontainers, precisa de Docker): `./mvnw test-compile failsafe:integration-test failsafe:verify -Dit.test=TutoriaApplicationIT`
- Compilar: `./mvnw -B clean compile`

Frontend (em `frontend/`; o CI usa Node 22):
- Instalar: `npm ci`
- Rodar: `npm run dev` (porta 5173)
- Lint: `npm run lint` (oxlint, não ESLint)
- Build: `npm run build` (`tsc -b && vite build`)
- Testes: `npm run test:run` (o `npm test` entra em modo watch)

E2E (Playwright; precisa de Docker, Java 21, dependências do frontend e Chromium):
- Instalar: `npm ci --prefix e2e`; depois, em `e2e/`, `npx playwright install chromium`.
- Na raiz: `npm test --prefix e2e` prepara o banco, espera backend/frontend, executa a suíte e encerra o ambiente.
- Verificar tipos: `npm run check --prefix e2e`; listar cenários: `npm run test:list --prefix e2e`.
- O runner gerencia o banco `tutoria_playwright` na 5435, backend com perfil `e2e` na 8082 e frontend na 5174.
- Nunca compartilhar esse banco/perfil com Newman.

Testes de API (coleções em `postman-tests/collections/`; precisa de Docker e do backend rodando):
- Subir o banco: `docker compose -f postman-tests/docker-compose.api.yml up -d --wait` (banco `tutoria_api`, porta 5434)
- Subir o backend (em `backend/`): `./mvnw spring-boot:run -Dspring-boot.run.profiles=api` (porta 8081)
- Rodar todas as coleções (na raiz do repo): `bash postman-tests/run.sh` (sobrescreve `baseUrl` para `http://127.0.0.1:8081`)
- Cada coleção cadastra o próprio usuário (e-mail único) e guarda o JWT em variável da própria coleção; nunca coloque senhas ou tokens reais nelas.
## Configuração local
- O backend lê variáveis de ambiente e arquivo `.env` (spring-dotenv). **Sem valor padrão**, precisam existir: `MAIL_USERNAME`, `MAIL_PASSWORD`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`.
- Com valor padrão para dev: `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `APP_FRONTEND_BASE_URL`.
- O frontend usa `VITE_API_URL` para apontar para a API.
- Fotos ficam no Cloudflare R2 (via AWS SDK S3); o `FotoService` gera URLs assinadas.
- **Nunca** commitar `.env` ou credenciais.

## Arquitetura e convenções
Backend:
- Camadas: Controller → Service → Repository → banco. Regra de negócio fica no `service`, nunca no controller.
- Controllers recebem e devolvem **DTOs**; nunca expor entidades JPA (ex.: não vazar `senha_hash`). Validação com Bean Validation nos DTOs.
- Conversão DTO ↔ entidade com **MapStruct** (`mapper/`); Lombok nas entidades e DTOs.
- Autenticação com Spring Security + JWT (java-jwt).
- A documentação do backend prevê o padrão **Strategy** para o cálculo de notas da sessão (`CalculoNotaStrategy`); siga esse padrão em vez de `if/else` longos.
- Nomes de classes, tabelas e variáveis do domínio ficam **em português** (`Usuario`, `Turma`, `Sessao`, `Problema`).

Frontend:
- Código novo vai em `src/feature/<dominio>/`; só vai para `shared/` o que é usado por mais de uma feature.
- Chamadas HTTP somente em arquivos `*Service.ts`, usando a instância de `shared/services/api.ts`.
- Componentes funcionais com hooks, UI com Material UI (MUI).
- Textos da interface em português.
- Antes de criar um service novo, procure se já existe: há `turmaService`, `sessaoService`, `problemaService` e `modeloService` repetidos entre features.

Testes:
- Backend, services: JUnit + Mockito. Toda regra de negócio nova em `service` deve ter testes básicos.
- Backend, controllers: **não escreva novos testes `@WebMvcTest`**. Os controllers passaram a ser cobertos pela coleção do Postman em `postman-tests/` (os "Testes de API"). Ao criar ou alterar um endpoint, avise o usuário para atualizar a coleção; só edite o JSON da coleção se ele pedir.
- Backend, integração: Testcontainers, classes terminadas em `IT`.
- Frontend: **não escreva testes unitários novos por padrão**; a validação é feita navegando localmente. No máximo, testes de navegação entre as páginas da funcionalidade alterada.
- Frontend, testes existentes (Vitest + Testing Library + MSW, arquivos `*.test.tsx`) continuam rodando no CI. Se sua mudança quebrar algum, corrija ou ajuste o teste (por exemplo, mockando o service novo que a página passou a usar).
- Ao terminar uma mudança de interface, diga ao usuário o que conferir navegando localmente.

## Git e CI
- `main` é protegida; **não commitar direto nela**. Branches: `feature/<nome>` ou `fix/<nome>`.
- Commits pequenos e separados, no formato `tipo: descrição` em português (`feat`, `fix`, `test`, `docs`, `chore`). Nada de `git add .` com muitas mudanças misturadas.
- PR para `main` exige 1 aprovação e CI verde. Detalhes em `CONTRIBUTING.md`.
- Workflows: `maven-ci.yaml` (backend), `react-ci.yaml` (lint, build e testes do frontend), `newman-ci.yaml` (testes de API em PR), `playwright-ci.yaml` (E2E em PR e execução manual), `render-cd.yaml` e `vercel-cd.yaml` (deploy após CI verde na `main`).
- Não faça commit, push nem abra PR sem o usuário pedir.

## Antes de dar uma tarefa por concluída
- Mexeu no backend: `./mvnw test`
- Mexeu no frontend: `npm run lint`, `npm run build` e `npm run test:run`
- Mexeu em fluxo que atravessa front e back: considere um teste em `e2e/`
- Mexeu em controller ou endpoint: avise o usuário para atualizar a coleção em `postman-tests/`

## Cuidados
- **Flyway está desligado** (`spring.flyway.enabled=false`) e o schema é criado pelo Hibernate (`ddl-auto=update`), com um comentário no `application.properties` indicando que isso é temporário. As migrations V1–V5 existem, mas hoje não são aplicadas. Não edite migrations existentes e pergunte antes de mexer nessa configuração.
- Não alterar versões de dependências (`pom.xml`, `package.json`) sem o usuário pedir.
- Não editar nem commitar arquivos gerados: `frontend/dist/`, `e2e/playwright-report/`, `e2e/test-results/`, `backend/target/`. Ignore também `frontend/src.zip`.
- Não expor segredos em logs, testes ou exemplos.
