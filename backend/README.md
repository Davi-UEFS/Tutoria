
# Backend — Tutoria

Esta pasta contém o código do backend do Tutoria. Utiliza Java 21, Spring Boot e Maven.

## Pré-requisitos

- JDK 21
- Maven
- Docker

As dependências do projeto (ex.: Spring Boot) já estão declaradas no `pom.xml`. Não é preciso instalar nada manualmente além do JDK e do Maven; este úlitmo baixa o resto automaticamente na primeira execução.

## Como rodar localmente

```bash
./mvnw spring-boot:run
```

## Como rodar os testes

```bash
./mvnw test     # testes unitários
./mvnw verify   # testes unitários + testes de integração
```

## Configuração / variáveis de ambiente

### Variáveis de ambiente
As variáveis de ambiente são definidas no arquivo `application.properties`. Se destacam:

- ENVs para serviço de email
- ENVs para serviço de storage de imagens (AWS S3/R2 Cloudflare)
- CORS

### Perfis

Para popular o banco de desenvolvimento com usuários e turmas, utilize o perfil `dev`. Os testes usam perfis e bancos separados: `api` para Newman (API 8081, PostgreSQL 5434) e `e2e` para Playwright (API 8082, PostgreSQL 5435). Veja o [mapa dos bancos e os comandos](../e2e/README.md).

### Docker

Ao rodar `./mvnw spring-boot:run`, um contêiner Docker com Postgre (versão 18) sobe automaticamente na porta 5433.

## Render/Neon
O backend é hospedado no Render, no servidor de Ohio (US-East). O banco de dados é hospedado no Neon (US-East).
Em produção, o serviço dorme quando há 15m sem requisições. Por isso, pode demorar para responder no primeiro acesso.

## MCP com Spring AI

O backend expõe as ações de domínio do tutor como tools em `/mcp`, usando
Streamable HTTP e Spring AI 2.0.3. O Claude descobre essas ferramentas e decide
quais chamar; o Tutoria executa as regras de negócio e os cálculos nos serviços
existentes. Não há chamada a modelos, chave da Anthropic ou `ChatClient` no
backend. O MCP fica habilitado na configuração padrão, sem perfil adicional.
O uso da IA fica na conta do usuário; a hospedagem da API e do banco
continua sendo responsabilidade do projeto.

Para iniciar, configure as variáveis normais do backend e informe o UUID de um
**tutor ativo já existente** no banco:

```bash
cd backend
export MCP_USUARIO_ID="<UUID do tutor existente>"
./mvnw spring-boot:run
```

O UUID pode ser configurado em `application.properties`. O valor padrão
`00000000-0000-0000-0000-000000000001` é apenas uma referência fixa: essa configuração
não cria usuários. As tools retornam erro se o usuário não existir ou não for um
tutor ativo. Nenhuma tool aceita `tutorId` como argumento nem simula autenticação
no `SecurityContext`.

Use a configuração padrão ou o perfil `dev` que já utiliza, com as variáveis
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` e `R2_BUCKET_NAME`
do seu ambiente de teste. O MCP reutiliza o R2 configurado no backend e não
exige um modo de storage ou perfil adicional. Em produção, use as credenciais
de produção nas mesmas variáveis.

Localmente, o endpoint é `http://localhost:8080/mcp`. Para um conector remoto
do Claude, use a URL HTTPS acessível externamente, incluindo o caminho `/mcp`,
por exemplo `https://seu-backend.example/mcp`. O Claude remoto se conecta pela
infraestrutura da Anthropic e não alcança o `localhost` da sua máquina. Veja a
[documentação de conectores remotos do Claude](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

O MCP é um protótipo **sem autenticação**: qualquer cliente que alcance
`/mcp` pode operar como o tutor fixo. As rotas REST mantêm sua autenticação
normal. Para desabilitar o servidor MCP, defina
`SPRING_AI_MCP_SERVER_ENABLED=false`.

As 45 tools disponíveis são:

| Área | Tools |
| --- | --- |
| Turmas | `listar_turmas`, `obter_turma`, `criar_turma`, `atualizar_turma`, `inativar_turma`, `aplicar_modelo_turma` |
| Alunos e modelos | `listar_alunos_turma`, `remover_aluno_turma`, `listar_modelos`, `obter_configuracao_avaliacao` |
| Problemas | `listar_problemas`, `obter_problema`, `criar_problema`, `atualizar_problema`, `inativar_problema` |
| Sessões | `listar_sessoes_turma`, `listar_sessoes_problema`, `listar_historico_sessoes`, `obter_sessao`, `criar_sessao`, `atualizar_sessao`, `arquivar_sessao` |
| Chamada | `obter_chamada`, `listar_papeis`, `registrar_chamada` |
| Avaliações | `obter_avaliacao_aluno`, `avaliar_aluno_rubricas`, `avaliar_aluno_nota_direta`, `obter_decisao_notas`, `atualizar_decisao_notas`, `obter_notas_problema`, `listar_autoavaliacoes_sessao`, `retificar_autoavaliacao` |
| Tags | `listar_tags`, `criar_tag`, `inativar_tag`, `listar_tags_participacao`, `adicionar_tag_participacao`, `remover_tag_participacao` |
| Feedbacks | `registrar_feedback_individual`, `obter_feedback_coletivo`, `registrar_feedback_coletivo` |
| Consultas | `obter_metricas_turma`, `obter_historico_desempenho`, `obter_media_sessao` |

Comece pelas consultas para obter IDs reais. As listagens paginadas aceitam
`pagina` a partir de zero e `tamanho` entre 1 e 100 (padrão 20). As respostas
contêm DTOs, e não entidades JPA. As entradas são validadas com Bean Validation
também nas chamadas MCP; erros de domínio são retornados como erros da tool.

Exemplo de argumentos para `criar_problema`:

```json
{
  "turmaId": "<UUID retornado por listar_turmas>",
  "dados": {
    "titulo": "Problema 1",
    "dataInicio": "2026-12-01",
    "dataFim": "2026-12-15"
  }
}
```

Na chamada, `papelId` e `observacaoIndividual` nulos removem esses campos dos
alunos enviados; consulte `obter_chamada` antes de editar para preservar os
demais valores. Os alunos omitidos não são alterados. Para tags, use o
`participacaoId` retornado pela chamada, que é diferente de `alunoId` e `sessaoId`.
Os pesos de tutor/autoavaliação/pares de uma turma somam **100%**. Para avaliações
por rubricas, consulte a configuração da turma e envie os níveis escolhidos;
o backend calcula as notas. Para aluno sem papel, envie apenas `itens` em
`dados` na tool `avaliar_aluno_rubricas`, omitindo `nivelAvaliacaoPapel`.

Exportações PDF/Excel ficaram para a próxima etapa, com a intenção de retornar
links temporários de download em vez de bytes ou Base64 no contexto do Claude.
A gestão da conta (perfil, foto e senha) também foi adiada. Operações exclusivas
de administrador ou aluno não são expostas.

Validação:

```bash
./mvnw test
./mvnw test-compile failsafe:integration-test failsafe:verify -Dit.test=McpServerIT
./mvnw test-compile failsafe:integration-test failsafe:verify -Dit.test=TutoriaMcpInicializacaoIT
```

`McpServerIT` verifica o transporte HTTP real (`initialize`, `tools/list` e
`tools/call`), a inicialização sem perfis adicionais e a proteção
das rotas REST, usando mocks dos serviços de domínio, sem banco e sem acessar
o Claude. O novo endpoint `/mcp` também deve ser coberto
pela coleção de API em `postman-tests/`.

`TutoriaMcpInicializacaoIT` exige Docker e sobe a aplicação completa, sem perfil
ativo, com valores fictícios nas variáveis do R2 e PostgreSQL temporário via
Testcontainers. Ele valida a inicialização real sem acessar o storage nem os
bancos de desenvolvimento ou de produção, além da criação, consulta e
atualização de turmas via MCP sem JWT, usando os serviços reais. Também cobre
chamada sem papel e avaliação por rubricas nos níveis 3, 4 e 5 sem enviar
`nivelAvaliacaoPapel`, preservando a participação sem papel e a sessão aberta.

##  Arquitetura

### Arquitetura em Camadas (Layered Architecture)

A Arquitetura em Camadas é a escolha mais sólida e pragmática para a complexidade do sistema e o tamanho da equipe. Ela divide o código em responsabilidades verticais claras:

```
[ Controller Layer ] -> Trata requisições HTTP, rotas e DTOs
        ↓
  [ Service Layer ]   -> Concentra as Regras de Negócio, Cálculo de Notas e Ponderações
        ↓
 [ Repository Layer ] -> Realiza a comunicação direta com o banco PostgreSQL via Spring Data JPA
        ↓
   [ Database ]       -> Banco de dados relacional

```

## Padrões de Projeto Complementares

Além da estrutura geral em camadas, a utilização de padrões GoF (Gang of Four) e padrões do ecossistema Enterprise resolvem problemas específicos do sistema:

### A. DTO (Data Transfer Object)

* **Onde aplicar:** Na comunicação entre o *Controller* e a API REST.
* **Por que usar:** Protege as entidades do banco de dados (ex: não expor `senha_hash` da tabela `usuario`). Permite validar entradas com anotações (ex: `@NotNull`, `@Min`, `@Max`) antes de atingir a regra de negócio e evita o tráfego de dados desnecessários na rede.

### B. Serviço de domínio para cálculo de notas

* **Onde aplicar:** Em `CalculoNotaService`, injetado por construtor nos serviços de avaliação.
* **Responsabilidade:** Centralizar o cálculo das rubricas, aplicação do papel, autoavaliação, pares e nota final da sessão, consultando os registros necessários e salvando as notas derivadas.
* **Divisão:** Os serviços de avaliação continuam validando e salvando as escolhas e os envios. As regras e fórmulas estão em [Lógica das notas](LOGICA_NOTAS.md).

### C. Repository Pattern (Spring Data JPA)

* **Onde aplicar:** Na camada de persistência.
* **Por que usar:** Abstrai o acesso ao banco PostgreSQL. Permite realizar operações CRUD básicas de forma automática e criar consultas customizadas (*JPQL* ou *Native Queries*) para relatórios consolidados (`US08`) sem misturar comandos SQL com a lógica de negócio.

---
