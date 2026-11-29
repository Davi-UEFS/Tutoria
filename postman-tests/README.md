# Testes de API (Postman + Newman)

Esta pasta guarda os **testes de API** do backend do Tutoria. Eles substituem os testes `@WebMvcTest` dos controllers: em vez de mockar o Spring, chamamos a API de verdade (com banco real) e conferimos as respostas.

- **Postman** é onde a gente escreve e depura as requisições e os testes.
- **Newman** é o executor de linha de comando do Postman. Ele roda os mesmos arquivos no terminal e no CI, sem precisar abrir o Postman nem de conta.

## Estrutura

```
postman-tests/
├── README.md
└── collections/
    ├── turma.postman_collection.json
    ├── sessao.postman_collection.json
    └── ...
```

Regra: **uma coleção por controller**. Ao adicionar/modificar um controller, atualizar a coleção correspondente.

## Regras que valem para todas as coleções

1. **Cada coleção é independente.** Ela cadastra o próprio usuário, faz o próprio login e cria os próprios dados. Uma coleção independe de outra e por isso a ordem não importa.
2. **Entidades únicas.** Embora as coleções sejam independentes, a aplicação rodando é a mesma para todas. Por isso,
   **SEMPRE CHEQUE** se o usuário/turma/modelo/etc... que criou já não existe.
3. **Sem envs.** Não coloque senhas reais, tokens ou chaves nas coleções.
4. **A ordem das requisições dentro da coleção importa.** Já dentro de uma coleção, a ordem **IMPORTA**. Quando
   criar uma para um Controller novo, lembre de primeiro criar e realizar as autenticações necessárias para só
   então testar a funcionalidade.

## Pré-requisitos

- [Postman](https://www.postman.com/downloads/)
- Docker (sobe o Postgres)
- JDK 21 (sobe o backend)
- Node 22 (roda o Newman via `npx`; não precisa instalar nada globalmente)

## Como rodar localmente

Use o banco exclusivo de API e o perfil `api`. A API de desenvolvimento (`8080`) e a do Playwright (`8082`) são independentes.

Na raiz do repositório:

```bash
docker compose -f postman-tests/docker-compose.api.yml up -d --wait
```

Em outro terminal, dentro de `backend/`:

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=api
```

Aguarde `http://127.0.0.1:8081/actuator/health/readiness` retornar `UP`.
Para rodar todas as coleções, na raiz:

```bash
bash postman-tests/run.sh
```

Ou uma só:

```bash
npx newman run postman-tests/collections/<SeuControllerASerTestado>.postman_collection.json --env-var baseUrl=http://127.0.0.1:8081 --env-var base_url=http://127.0.0.1:8081
```

No Postman, selecione um ambiente com `baseUrl=http://127.0.0.1:8081` e `base_url=http://127.0.0.1:8081` (a coleção `tutoria-chamada` usa o segundo nome). O ambiente sobrescreve as variáveis das coleções. As coleções antigas ainda têm `8080` como valor padrão; o script e o CI sobrescrevem os dois nomes.

Ao terminar, pare o backend com Ctrl+C e remova somente o banco de API:

```bash
docker compose -f postman-tests/docker-compose.api.yml down
```

O banco usa `tmpfs`: os dados são descartados ao parar o container. Para reiniciar com um banco vazio, pare o backend, execute `down`/`up` acima e inicie o backend novamente. Nunca use o Compose de `e2e/` para Newman.
Veja o [mapa completo dos bancos](../e2e/README.md).

## Endpoints de auxílio

Para poupar trabalho, disponibilizei alguns endpoints que ajudam a fazer o setup. Lembrem-se de rodar o back usando perfil `api` (Newman), `e2e` (Playwright) ou `dev`, pois os endpoints só são habilitados nestes perfis.
Utilizem o Swagger (`/swagger-ui/index.html`) para encontrar os DTOs de Response.

### ```/api/test-support/aluno```

Cria um aluno e retorna um response com os dados E O TOKEN PARA AUTENTICAÇÃO. Não é necessário fazer login. Apenas pegue o token criado e utilize como Auth nas requisições seguintes.

### ```/api/test-support/tutor```

Cria um tutor e retorna um response com os dados E O TOKEN PARA AUTENTICAÇÃO. Não é necessário fazer login. Apenas pegue o token criado e utilize como Auth nas requisições seguintes.

### ```POST /api/test-support/admin```

Cria um administrador exclusivo, ativo, sem foto e com matrícula nula. Não recebe corpo e retorna HTTP 200 com o mesmo `UsuarioTestDTO` dos helpers de aluno/tutor, incluindo senha fictícia e token. Não envia e-mail. Está disponível apenas nos perfis `dev`, `api` e `e2e`.

### ```/api/test-support/turma2problema2sessao```

Cria uma turma com dois problemas e duas sessões para cada. Um modelo padrão é criado e vinculado à turma, já configurando os critérios e rubricas. É necessário fornecer o token do professor a ser o dono da turma (pode usar o endpoint anterior para criar).

### ```/api/test-support/popular-turma```

Não precisa de auth. Cria 10 alunos e os ingressa utilizando o código da turma dado. Você pode obter o código no response do método anterior de turma. É necessário montar o body do Request como JSON, com corpo:

```
    {
    "codigoConvite":"<codigode6digitosaqui>"
    }
```

> [!NOTE]
> Me avisem se precisarem de mais endpoints.

## Como criar uma coleção nova

Para as rotas e os campos de cada requisição, consulte o Swagger.

### 1. Crie a coleção e a variável `baseUrl`

No Postman, crie uma coleção chamada pelo controller (ex.: `turma`). Na aba **Variables** da coleção, crie:

| Variável  | Valor inicial           |
|-----------|-------------------------|
| `baseUrl` | `http://127.0.0.1:8081` |

Todas as requisições usam `{{baseUrl}}/...` em vez de escrever o endereço.

### 2. Prepare as entidades necessárias para o teste

Pode utilizar SQL ou os endpoints.

### 3. Crie as requisições do controller e escreva os testes

As requisições devem seguir como o Swagger (ou seja, seguindo os endpoints e DTOs usados no Controller).

Para enviar um corpo JSON, use a aba **Headers** e informe Key = `Content-Type` Value = `application/json`. Em seguida,
cole o corpo JSON na aba **Body**. O corpo deve seguir o DTO do Controller.

Para testar de fato, use a aba **Scripts → After-response**, e escreva os testes:

```js

EXEMPLO: CRIAÇÃO DE TURMA
// Confere se retornou 201
pm.test("retorna 201", () => pm.response.to.have.status(201));

// Confere se retornou o id da turma no corpo (DTO)
pm.test("devolve o id", () => {
  pm.expect(pm.response.json()).to.have.property("id");
});

// ISSO NÃO É UM TESTE. É PARA GUARDAR O ID DA TURMA PARA O CONTEXTO DO POSTMAN.
// guarda o id da turma na env "turmaId". As requisições podem usar {{turmaId}}
pm.collectionVariables.set("turmaId", pm.response.json().id);
```

Os testes verificam o response e se ele bate com o esperado.
Adicione também nesta aba quaisquer variáveis de ambientes a serem setadas com base na resposta (
ex.: turmaId, token, problemaId, sessaoId,...
)

Para cada endpoint, procure cobrir pelo menos:

- o **caminho feliz** (status e campos principais da resposta);
- o **caminho errado** (status e campos principais da resposta);
- um **dado inválido** (a API deve devolver erro de validação);
- **sem token** (a API deve recusar);
- um **recurso inexistente** (a API deve devolver 404).


### 5. Exporte a coleção para JSON

A exportação difere de versão para versão. Nesse caso, pesquisa na Internet como fazer.

## Quando o endpoint muda

Se você criou ou alterou um endpoint, atualize a coleção correspondente no mesmo PR: ajuste as requisições, refaça o export e rode o Newman
