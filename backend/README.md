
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
Streamable HTTP sem sessão (`protocol=STATELESS`), execução síncrona e Spring AI 2.0.3. O Claude descobre essas ferramentas e decide
quais chamar; o Tutoria executa as regras de negócio e os cálculos nos serviços
existentes. Não há chamada a modelos, chave da Anthropic ou `ChatClient` no
backend. O MCP fica habilitado na configuração padrão, sem perfil adicional.
O uso da IA fica na conta do usuário; a hospedagem da API e do banco
continua sendo responsabilidade do projeto.

### Instruções para os agentes

Revise as regras de negócio em
[`src/main/resources/mcp/instrucoes.md`](src/main/resources/mcp/instrucoes.md).
O arquivo contém as orientações de domínio e as diferenças conhecidas entre interface e serviços.
As orientações gerais existentes em `spring.ai.mcp.server.instructions` ficam em
`application.properties` e formam um resumo curto enviado em `initialize`.
As regras essenciais de data ficam no início desse resumo. Mantenha esse trecho
coerente com o manual ao revisar essas regras. O documento completo não é mais
anexado às instruções iniciais: alguns clientes podem cortar ou resumir o texto
antes de mostrá-lo ao modelo, mesmo quando o HTTP entrega todo o conteúdo.

`tutoria.mcp.instrucoes` aponta para o Markdown lido em UTF-8 na inicialização.
A tool de leitura `consultar_regras_tutoria` permite obter o texto sem depender
de arquivos no ambiente do agente nem de suporte a MCP resources:

- Sem argumentos, retorna o índice dos assuntos com seus códigos e quantidades de páginas.
- Com `{"assunto":"sessoes","pagina":0}`, retorna a primeira página das regras de sessão.
- Use `proximaPagina` para continuar até seu valor ser nulo. Cada página tem até 2400 caracteres Unicode.
- Com `assunto="completo"`, é possível ler e reconstruir o Markdown inteiro por páginas.

Os assuntos são gerados a partir dos títulos `##` do arquivo; os subtítulos `###`
continuam dentro do assunto correspondente. A resposta inclui `versaoDocumento`,
um SHA-256 do conteúdo, também informado no resumo inicial para identificar
versões antigas. O arquivo é incluído no JAR e não é relido a cada mensagem.
Após editar, reinicie ou atualize a instância do backend que o cliente usa,
reconecte o MCP para atualizar o catálogo e, se o chat ainda citar contexto antigo,
comece uma nova conversa. O servidor anuncia versão `1.1.0` e 46 tools.

Os testes verificam o resumo curto e a reconstrução integral do manual pelo
HTTP, até sua última página. Isso não comprova como a conta real do Claude ou
outro cliente inclui os resultados no contexto do modelo.

As descrições específicas de cada operação continuam nas anotações `@McpTool` e
`@McpToolParam` em `src/main/java/com/Wonderwall/tutoria/mcp/`, para edição separada.

### Configuração e uso

Para iniciar, configure as variáveis normais do backend:

```bash
cd backend
./mvnw spring-boot:run
```

Faça login como **tutor ativo** pelo endpoint existente `POST /api/auth/login`,
com o JSON de email e senha do Tutoria. Configure o campo `token` da resposta no
cliente MCP como cabeçalho HTTP, enviado em **todas** as requisições:

```http
Authorization: Bearer <JWT retornado pelo login>
```

O JWT é o mesmo usado pela API REST e expira em duas horas, independentemente do
fuso do servidor. Ao expirar, faça login novamente e atualize a credencial no
cliente. Esta etapa não cria token exclusivo, refresh token ou OAuth.

`/mcp` e suas subrotas exigem o papel `TUTOR`. Sem token, com token inválido ou
expirado, ou com usuário inexistente/inativo, a resposta é HTTP `401`. Alunos e
administradores autenticados recebem HTTP `403`. O backend consulta o usuário
em cada requisição, portanto a desativação ou mudança de perfil também afeta
um token que ainda não expirou. Erros de autorização sobre registros de outro
tutor são retornados como erros das tools, pelas validações dos serviços.

`AcessoMcpService` obtém o tutor pelo `SecurityUtil`, a partir do `SecurityContext`
preenchido pelo filtro JWT. Não existe mais configuração `MCP_USUARIO_ID` nem
fallback para um tutor fixo. Nenhuma tool recebe `tutorId` como argumento.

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

O modo `STATELESS` mantém o transporte Streamable HTTP e dispensa sessões MCP
persistentes e o cabeçalho `Mcp-Session-Id`. Isso evita manter uma sessão de
transporte compartilhável entre identidades. As tools atuais não precisam de
sampling, elicitation ou notificações do servidor para o cliente. A execução
`SYNC` com `immediateExecution(true)` mantém as tools na thread HTTP e permite
usar o `SecurityContext` da requisição, sem propagação global de ThreadLocal.
Mantenha essa configuração ao usar o acesso por `SecurityUtil`.

O servidor e o cliente continuam negociando o protocolo em `initialize`.
`notifications/initialized`, `tools/list` e `tools/call` também precisam do JWT;
inicializar uma conexão não autentica requisições posteriores sem o cabeçalho.
Para desabilitar o servidor MCP, defina
`SPRING_AI_MCP_SERVER_ENABLED=false`.

### Credencial nos clientes MCP

No Inspector, escolha Streamable HTTP, informe a URL `/mcp` e configure o
cabeçalho `Authorization` com o valor completo `Bearer <JWT>` nas opções de
autenticação/cabeçalhos do servidor. O valor é configurado no cliente; não vai
em argumentos de tools, no Markdown, na URL nem em mensagens ao modelo.

O Claude Code permite cabeçalhos em servidores HTTP e expansão de variáveis
de ambiente na configuração. Exemplo de configuração local, sem salvar o JWT
literal no arquivo:

```json
{
  "mcpServers": {
    "tutoria": {
      "type": "http",
      "url": "http://localhost:8080/mcp",
      "headers": { "Authorization": "Bearer ${TUTORIA_MCP_JWT}" }
    }
  }
}
```

Defina `TUTORIA_MCP_JWT` somente no ambiente do cliente, com o JWT obtido no
login. Consulte a [documentação do Claude Code](https://code.claude.com/docs/en/mcp).

No Claude web, quando **Request headers** estiver disponível, escolha **No sign-in**
e configure `Authorization` como obrigatório, com `Bearer <JWT>`. O recurso está
em beta, limitado a algumas organizações, e compartilha a credencial entre os
usuários do conector. Atualizar o token exige recriar o conector segundo a
[documentação do Claude](https://claude.com/docs/connectors/custom/add-unlisted#authenticate-with-request-headers),
o que torna a renovação a cada duas horas pouco prática. Sem essa opção, teste
com Inspector ou Claude Code. A autenticação JWT do Tutoria continua obrigatória;
o acesso na conta real do Claude não foi testado. OAuth e JWT exclusivo para MCP
ficam para avaliação posterior.

As 46 tools disponíveis são:

| Área | Tools |
| --- | --- |
| Regras de uso | `consultar_regras_tutoria` |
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
`tools/call`) com JWT real, resumo inicial curto, leitura paginada do manual completo, ausência de sessão MCP,
rejeição de credenciais inválidas/expiradas e perfis sem acesso, revalidação do
usuário e contexto correto em tools concorrentes de dois tutores. Os serviços
de domínio e a busca de usuários são simulados, sem banco ou acesso ao Claude.
A coleção de API em `postman-tests/` deve acompanhar a autenticação de `/mcp`.

`TutoriaMcpInicializacaoIT` exige Docker e sobe a aplicação completa, sem perfil
ativo, com valores fictícios nas variáveis do R2 e PostgreSQL temporário via
Testcontainers. Ele valida a inicialização real sem acessar o storage nem os
bancos de desenvolvimento ou de produção, além da criação, consulta e
atualização de turmas via MCP com JWT obtido no login HTTP existente, usando
os serviços reais. Verifica que dois tutores não consultam nem alteram as turmas
um do outro, que `professorId` não substitui a identidade do JWT e que as consultas
de sessão/chamada respeitam o tutor responsável. Também cobre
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
