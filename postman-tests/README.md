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

- [Postman](https://www.postman.com/downloads/) (o app de desktop)
- Docker (sobe o Postgres)
- JDK 21 (sobe o backend)
- Node 22 (roda o Newman via `npx`; não precisa instalar nada globalmente)

## Como rodar localmente

Rode o backend com `./mvnw spring-boot:run` e aguarde até que o back esteja pronto. 
> [!TIP]
> Pode usar o endpoint (`http://localhost:8080/actuator/health/readiness`) e verificar se retorna `UP`.

Para rodar todos os testes:

```bash
for c in postman-tests/collections/*.postman_collection.json; do npx newman run "$c" || exit 1; done
```

Ou **uma só**:

```bash
npx newman run postman-tests/collections/<SeuControllerASerTestado>.postman_collection.json
```

## Como criar uma coleção nova

Para as rotas e os campos de cada requisição, consulte o Swagger (`/swagger-ui/index.html`).

### 1. Crie a coleção e a variável `baseUrl`

No Postman, crie uma coleção chamada pelo controller (ex.: `turma`). Na aba **Variables** da coleção, crie:

| Variável  | Valor inicial           |
|-----------|-------------------------|
| `baseUrl` | `http://localhost:8080` |

Todas as requisições usam `{{baseUrl}}/...` em vez de escrever o endereço.

### 2. Autenticação em um lugar só

Na aba **Authorization** da coleção, escolha **Bearer Token** e preencha com `{{token}}`.
Todas as requisições da coleção herdam isso e usam o token para passar pela autorização do backend.

### 3. Crie uma pasta de setup (cadastro e login)

Dentro dela, crie duas requisições: uma de cadastro e outra de login.

Lembre-se de colocar um email único na criação para não gerar duplicidade.

**Login** Nas configurações da requisição, na aba **Scripts → Post-response**, guarde o token:

```js
const json = pm.response.json();
pm.collectionVariables.set("token", json.token); // ajuste ao nome do campo da resposta real
```
Isso salva o token retornado pelo backend e guarda para o resto das requisições.

Como esta é a requisição que faz a autoricação, escolha **No Auth** na aba **Authorization**.

### 4. Crie as requisições do controller e escreva os testes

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

No Postman: botão **⋯** da coleção → **Export** → **Collection v2.1** → salve em `postman-tests/collections/<controller>.postman_collection.json`. Se o arquivo já existir, sobrescreva.

### 6. Rode no Newman antes de abrir o PR

Execute o comando da seção "Como rodar localmente" com a coleção nova. O Postman e o Newman podem se comportar de forma diferente (por exemplo, em variáveis não definidas), então confirme que passa no terminal.

## Quando o endpoint muda

Se você criou ou alterou um endpoint, atualize a coleção correspondente no mesmo PR: ajuste as requisições, refaça o export e rode o Newman. Se a mudança afetar o cadastro ou o login, ajuste a pasta de setup em **todas** as coleções.
