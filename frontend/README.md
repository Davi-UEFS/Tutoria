# Frontend — Tutoria

Esta pasta contém o código do frontend do Tutoria. Utiliza React 19.2 + Vite, com Node 22.

## Pré-requisitos

- Node 22 ou superior.

As dependências do projeto já estão declaradas no `package.json`, junto com o `package-lock.json`, que trava as versões exatas.

## Como instalar as dependências

```bash
npm install
```

`npm ci` lê o `package.json`, baixa todas as bibliotecas que o projeto usa e coloca numa pasta `node_modules` (ela não fica no repositório).

## Instalação do Material UI

Caso precise adicionar o Material UI e seus pacotes de estilização manualmente ao projeto, execute:

### Core do Material UI + Emotion (motor de estilização)
```bash
npm install @mui/material @emotion/react @emotion/styled
```

### Biblioteca de ícones (opcional)
```bash
npm install @mui/icons-material
```

> [!IMPORTANT]
> Rode este comando após clonar o repositório para conseguir usar qualquer outro comando abaixo.

## Como rodar localmente

```bash
npm run dev
```

## Como buildar

```bash
npm run build
```

## Como rodar os testes

```bash
npm test:run
```

## Configuração / variáveis de ambiente

A URL da API deve ser informada como variável de ambiente `VITE_API_URL`.
