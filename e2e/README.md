# Bancos locais e preparação do Playwright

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

## Preparação para Playwright

Esta pasta contém a infraestrutura de banco; o runner, as dependências e os cenários Playwright ainda precisam ser implementados.

Para validar o ambiente manualmente, na raiz:

```bash
docker compose -f e2e/docker-compose.e2e.yml up -d --wait
```

Em `backend/`, em outro terminal:

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=e2e
```

O readiness fica em `http://127.0.0.1:8082/actuator/health/readiness`.
Em `frontend/`, em um terceiro terminal:

```bash
VITE_API_URL=http://127.0.0.1:8082 npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Ao criar `playwright.config.ts`, use:

- `baseURL: 'http://127.0.0.1:5174'` e requisições de setup para `http://127.0.0.1:8082`.
- `webServer` próprio para API e frontend, com os comandos acima e `reuseExistingServer: false`, para não reaproveitar uma aplicação iniciada com outra configuração.
- Setup e teardown do Compose desta pasta, sem executar comandos no projeto Newman. Comece cada execução com um banco vazio; remova somente este projeto após encerrar os servidores.
- Dados exclusivos por teste/worker. O isolamento entre suítes não elimina disputas entre workers do mesmo Playwright. Não permita que um worker limpe o banco inteiro enquanto outros executam testes.

Para encerrar a validação manual, pare os dois servidores com Ctrl+C e, na raiz:

```bash
docker compose -f e2e/docker-compose.e2e.yml down
```

O `tmpfs` perde os dados ao parar o container. O comando acima afeta somente `tutoria-playwright`, sem remover o volume de desenvolvimento ou o banco Newman.

## Validação da reorganização

- `./mvnw test`: 537 testes passaram.
- IT `TutoriaApplicationIT`: passou; Testcontainers usou seu próprio PostgreSQL na porta aleatória 32769 nesta execução.
- Ambos os bancos e backends de teste subiram simultaneamente, com readiness `UP` e URLs JDBC distintas.
- Um usuário criado pelo helper da API Newman foi encontrado somente em `tutoria_api`, não em `tutoria_playwright`.
- Encerrar o Compose Playwright manteve o Newman disponível.
- Newman: 9 coleções, 212 requisições e 348 assertivas, sem falhas e sem requisições para a API de desenvolvimento. `tutoria-avaliacao` e `tutoria-chamada` ainda não contêm assertivas; sucesso de execução dessas duas não comprova cobertura funcional.
- Recursos criados para validar esta alteração foram encerrados/removidos; containers e volumes preexistentes foram preservados.
