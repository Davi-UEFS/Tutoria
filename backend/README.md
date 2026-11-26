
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
