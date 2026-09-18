
# Backend — Tutoria

Esta pasta contém o código do backend do Tutoria. Utiliza Java 21, Spring Boot e Maven.

## Pré-requisitos

- JDK 21
- Maven

As dependências do projeto (ex.: Spring Boot) já estão declaradas no `pom.xml`. Não é preciso instalar nada manualmente além do JDK e do Maven; este úlitmo baixa o resto automaticamente na primeira execução.

## Como rodar localmente

```bash
mvn spring-boot:run
```

## Como rodar os testes

```bash
mvn test     # testes unitários
mvn verify   # testes unitários + testes de integração
```

## Configuração / variáveis de ambiente

_A ser preenchido assim que o banco de dados (Neon) e o deploy (Render) estiverem configurados._

## Render/Neon
_Irei preencher quando configurá-los._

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

### B. Strategy Pattern (Padrão Estratégia)

* **Onde aplicar:** No motor de cálculo de notas da sessão (`US04`).
* **Por que usar:** A regra de nota da sessão varia dinamicamente dependendo das chaves da aula (`habilita_autoavaliacao` e `habilita_avaliacao_pares`) e do status de acolhimento em `avaliacao_par` (`status = 'acolhida'`).
* **Benefício:** Você cria uma interface `CalculoNotaStrategy` e implementações separadas (ex: `CalculoApenasTutorStrategy`, `CalculoPonderadoCompletoStrategy`). Isso elimina estruturas gigantescas de `if/else` no código, tornando o algoritmo de cálculo limpo e extensível.

### C. Repository Pattern (Spring Data JPA)

* **Onde aplicar:** Na camada de persistência.
* **Por que usar:** Abstrai o acesso ao banco PostgreSQL. Permite realizar operações CRUD básicas de forma automática e criar consultas customizadas (*JPQL* ou *Native Queries*) para relatórios consolidados (`US08`) sem misturar comandos SQL com a lógica de negócio.

---
