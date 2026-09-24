# Frontend — Tutoria

Esta pasta contém o código do frontend do Tutoria. Utiliza React + Vite, com Node 19.2.8.

## Pré-requisitos

- Node 19.2.8 ou superior.

As dependências do projeto já estão declaradas no `package.json`, junto com o `package-lock.json`, que trava as versões exatas.

## Como instalar as dependências

```bash
npm install
```

`npm install` lê o `package.json`, baixa todas as bibliotecas que o projeto usa e coloca numa pasta `node_modules` (ela não fica no repositório).

## Instalação do Material UI

Caso precise adicionar o Material UI e seus pacotes de estilização manualmente ao projeto, execute:

# Core do Material UI + Emotion (motor de estilização)
```bash
npm install @mui/material @emotion/react @emotion/styled
```

# Biblioteca de ícones (opcional)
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
npm test
```

## Configuração / variáveis de ambiente

_A ser preenchido assim que a URL da API hospedada (Render) e o deploy (Vercel) estiverem configurados._
