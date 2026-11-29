import {
  expect,
  type APIRequestContext,
  type Page,
  type Locator,
  type Response,
} from '@playwright/test';

import { randomUUID } from 'node:crypto';
import { API_URL } from './ambiente.js';

export interface DadosProblema {
  titulo: string;
  dataInicio: string;
  dataFim: string;
}

export interface ProblemaTeste extends DadosProblema {
  id: string;
  ativo: boolean;
}

// Gera uma data a partir de uma data de referência.
export function adicionarDias(
    dataBase: string,
    dias: number
): string {
  const data = new Date(`${dataBase}T00:00:00Z`);

  data.setUTCDate(data.getUTCDate() + dias);

  return data.toISOString().slice(0, 10);
}

// Gera dados independentes para cada cenário.
export function gerarDadosProblema(
    cenario: string,
    dataBase: string,
    inicioEmDias = 5,
    fimEmDias = 15
): DadosProblema {
  return {
    titulo: `Problema E2E ${cenario} ${randomUUID().slice(0, 8)}`,
    dataInicio: adicionarDias(dataBase, inicioEmDias),
    dataFim: adicionarDias(dataBase, fimEmDias),
  };
}

// Cria um problema diretamente pela API.
export async function criarProblema(
    request: APIRequestContext,
    tokenTutor: string,
    turmaId: string,
    dados: DadosProblema
): Promise<ProblemaTeste> {
  const resposta = await request.post(
      `${API_URL}/api/turmas/${turmaId}/problemas`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
        data: dados,
      }
  );

  expect(resposta.status()).toBe(201);

  const problema: ProblemaTeste = await resposta.json();

  expect(problema.id).toBeTruthy();

  return problema;
}

// Consulta um problema específico pela API.
export async function buscarProblema(
    request: APIRequestContext,
    tokenTutor: string,
    problemaId: string
): Promise<ProblemaTeste> {
  const resposta = await request.get(
      `${API_URL}/api/problemas/${problemaId}`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
      }
  );

  await expect(resposta).toBeOK();

  return await resposta.json();
}

// Lista os problemas ativos da turma.
export async function listarProblemas(
    request: APIRequestContext,
    tokenTutor: string,
    turmaId: string
): Promise<ProblemaTeste[]> {
  const resposta = await request.get(
      `${API_URL}/api/turmas/${turmaId}/problemas`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
      }
  );

  await expect(resposta).toBeOK();

  return await resposta.json();
}

// Abre a página de problemas da turma.
export async function abrirPaginaProblemas(
    page: Page,
    turmaId: string
): Promise<void> {
  await page.goto(`/turmas/${turmaId}/problemas`);

  await expect(
      page.getByText('Todos os problemas', {
        exact: true,
      })
  ).toBeVisible();
}

// Abre o modal de criação.
export async function abrirFormularioProblema(
    page: Page
): Promise<Locator> {
  await page.getByRole('button', {
    name: 'Criar novo problema',
    exact: true,
  }).click();

  const modal = page.getByRole('dialog', {
    name: 'Criar novo problema',
    exact: true,
  });

  await expect(modal).toBeVisible();

  return modal;
}

// Preenche os campos de criação ou edição.
export async function preencherFormularioProblema(
    modal: Locator,
    dados: DadosProblema
): Promise<void> {
  await modal
      .locator('input[type="name"]')
      .fill(dados.titulo);

  await modal
      .locator('input[type="date"]')
      .nth(0)
      .fill(dados.dataInicio);

  await modal
      .locator('input[type="date"]')
      .nth(1)
      .fill(dados.dataFim);
}

// Envia o formulário de criação pela interface.
export async function enviarFormularioProblema(
    page: Page,
    modal: Locator,
    turmaId: string
): Promise<Response> {
  const respostaCriacao = page.waitForResponse(
      response => {
        const url = new URL(response.url());

        return (
            url.origin === API_URL &&
            url.pathname === `/api/turmas/${turmaId}/problemas` &&
            response.request().method() === 'POST'
        );
      }
  );

  await modal.getByRole('button', {
    name: 'Salvar',
    exact: true,
  }).click();

  return await respostaCriacao;
}

export async function enviarFormularioEdicaoProblema(
    page: Page,
    modal: Locator,
    problemaId: string
): Promise<Response> {
  const respostaEdicao = page.waitForResponse(
      response => {
        const url = new URL(response.url());

        return (
            url.origin === API_URL &&
            url.pathname === `/api/problemas/${problemaId}` &&
            response.request().method() === 'PUT'
        );
      }
  );

  await modal.getByRole('button', {
    name: 'Salvar Alterações',
    exact: true,
  }).click();

  return await respostaEdicao;
}

export async function abrirFormularioEdicaoProblema(
    page: Page,
    tituloProblema: string
): Promise<Locator> {
  const titulo = page.getByText(tituloProblema, {
    exact: true,
  });

  await expect(titulo).toBeVisible();

  // Localiza o ancestral mais próximo que contém
  // o título e o botão de ações do problema.
  const card = titulo.locator(
      'xpath=ancestor::div[.//button[@aria-label="Abrir ações"]][1]'
  );

  await card.getByRole('button', {
    name: 'Abrir ações',
    exact: true,
  }).click();

  await page.getByRole('menuitem', {
    name: 'Editar problema',
    exact: true,
  }).click();

  const modal = page.getByRole('dialog', {
    name: 'Editar problema',
    exact: true,
  });

  await expect(modal).toBeVisible();

  return modal;
}