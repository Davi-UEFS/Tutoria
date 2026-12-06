import {
  expect,
  type APIRequestContext,
  type Page,
  type Locator,
  type Response,
} from '@playwright/test';

import { API_URL } from './ambiente.js';

export type StatusSessao =
    | 'PLANEJADA'
    | 'EM_ANDAMENTO'
    | 'CONCLUIDA'
    | 'ARQUIVADA';

export type ModeloAvaliacao = 'RUBRICAS' | 'DIRETA';

export interface DadosSessao {
  problema: string;
  dataPlanejada: string;
  status: StatusSessao;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  modeloAvaliacao?: ModeloAvaliacao;
}

export interface SessaoTeste {
  id: string;
  problemaId: string;
  nomeTurma: string;
  dataPlanejada: string;
  status: StatusSessao;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  modeloAvaliacao: ModeloAvaliacao;
}

// Cria uma sessão pela API.
export async function criarSessao(
    request: APIRequestContext,
    tokenTutor: string,
    dados: DadosSessao
): Promise<SessaoTeste> {
  const resposta = await request.post(
      `${API_URL}/api/sessoes`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
        data: dados,
      }
  );

  expect(resposta.status()).toBe(201);

  const sessao: SessaoTeste = await resposta.json();

  expect(sessao.id).toBeTruthy();

  return sessao;
}

// Consulta uma sessão existente.
export async function buscarSessao(
    request: APIRequestContext,
    token: string,
    sessaoId: string
): Promise<SessaoTeste> {
  const resposta = await request.get(
      `${API_URL}/api/sessoes/${sessaoId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
  );

  await expect(resposta).toBeOK();

  return await resposta.json();
}

// Atualiza uma sessão pela API.
export async function atualizarSessao(
    request: APIRequestContext,
    tokenTutor: string,
    sessaoId: string,
    dados: DadosSessao
): Promise<SessaoTeste> {
  const resposta = await request.put(
      `${API_URL}/api/sessoes`,
      {
        headers: {
          Authorization: `Bearer ${tokenTutor}`,
        },
        data: {
          sessao: sessaoId,
          ...dados,
        },
      }
  );

  expect(resposta.status()).toBe(200);

  const sessao: SessaoTeste = await resposta.json();

  expect(sessao.id).toBe(sessaoId);

  return sessao;
}

// Altera somente o status, preservando os demais dados.
export async function alterarStatusSessao(
    request: APIRequestContext,
    tokenTutor: string,
    sessao: SessaoTeste,
    status: StatusSessao
): Promise<SessaoTeste> {
  if (status === 'EM_ANDAMENTO' && sessao.dataPlanejada !== new Date().toISOString().slice(0, 10)) {
    const resposta = await request.post(`${API_URL}/api/test-support/sessoes/${sessao.id}/abrir-historico`, {
      headers: { Authorization: `Bearer ${tokenTutor}` },
    });
    expect(resposta.status()).toBe(200);
    return await resposta.json();
  }
  const atualizada = await atualizarSessao(
      request,
      tokenTutor,
      sessao.id,
      {
        problema: sessao.problemaId,
        dataPlanejada: sessao.dataPlanejada,
        status,
        autoavaliacao: sessao.autoavaliacao,
        avaliacaoPares: sessao.avaliacaoPares,
        modeloAvaliacao: sessao.modeloAvaliacao,
      }
  );

  expect(atualizada.status).toBe(status);

  return atualizada;
}

// Conclui uma sessão, passando pelo estado em andamento.
export async function concluirSessao(
    request: APIRequestContext,
    tokenTutor: string,
    sessao: SessaoTeste
): Promise<SessaoTeste> {
  const emAndamento = await alterarStatusSessao(
      request,
      tokenTutor,
      sessao,
      'EM_ANDAMENTO'
  );

  const concluida = await alterarStatusSessao(
      request,
      tokenTutor,
      emAndamento,
      'CONCLUIDA'
  );

  return concluida;
}

export interface DadosFormularioSessao {
  tituloProblema: string;
  dataPlanejada: string;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  modeloAvaliacao: ModeloAvaliacao;
}

// Lista as sessões vinculadas a um problema.
export async function listarSessoesDoProblema(
    request: APIRequestContext,
    token: string,
    problemaId: string
): Promise<SessaoTeste[]> {
  const resposta = await request.get(
      `${API_URL}/api/problemas/${problemaId}/sessoes`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          page: 0,
          size: 100,
        },
      }
  );

  await expect(resposta).toBeOK();

  const pagina = await resposta.json();

  return pagina.content;
}

// Abre a página de sessões da turma.
export async function abrirPaginaSessoes(
    page: Page,
    turmaId: string
): Promise<void> {
  await page.goto(`/turmas/${turmaId}/sessoes`);

  await expect(
      page.getByText('Todas as Sessões', {
        exact: true,
      })
  ).toBeVisible();
}

// Abre o formulário de criação.
export async function abrirFormularioSessao(
    page: Page
): Promise<Locator> {
  await page.getByRole('button', {
    name: /^Planejar sessão$/i,
  }).click();

  const modal = page.getByRole('dialog', {
    name: 'Planejar sessão',
    exact: true,
  });

  await expect(modal).toBeVisible();

  return modal;
}

// Preenche os campos do formulário.
export async function preencherFormularioSessao(
    page: Page,
    modal: Locator,
    dados: DadosFormularioSessao
): Promise<void> {
  const rotuloModelo =
      dados.modeloAvaliacao === 'RUBRICAS'
          ? 'Avaliação por rubricas'
          : 'Avaliação direta';

  await modal.getByRole('radio', {
    name: rotuloModelo,
    exact: true,
  }).check();

  await modal.getByRole('combobox').click();

  await page.getByRole('option', {
    name: dados.tituloProblema,
    exact: true,
  }).click();

  await modal.locator('input[type="date"]').fill(
      dados.dataPlanejada
  );

  await modal.getByLabel('Autoavaliação', {
    exact: true,
  }).setChecked(dados.autoavaliacao);

  await modal.getByLabel('Avaliação em pares', {
    exact: true,
  }).setChecked(dados.avaliacaoPares);
}

// Salva a sessão pela interface.
export async function enviarFormularioSessao(
    page: Page,
    modal: Locator,
    metodo: 'POST' | 'PUT' = 'POST'
): Promise<Response> {
  const respostaSalvamento = page.waitForResponse(
      response => {
        const url = new URL(response.url());

        return (
            url.origin === API_URL &&
            url.pathname === '/api/sessoes' &&
            response.request().method() === metodo
        );
      }
  );

  await modal.getByRole('button', {
    name: 'Salvar',
    exact: true,
  }).click();

  return await respostaSalvamento;
}

// Localiza uma sessão planejada pelo título exibido.
export function localizarCardSessaoPlanejada(
    page: Page,
    tituloSessao: string
): Locator {
  return page.getByText(tituloSessao, {
    exact: true,
  }).locator(
      'xpath=ancestor::div[.//button[@aria-label="Abrir ações"]][1]'
  );
}

// Verifica a data apresentada no card.
export async function verificarDataCardSessao(
    card: Locator,
    dataPlanejada: string
): Promise<void> {
  const data = new Date(`${dataPlanejada}T00:00:00Z`);

  const meses = [
    'JAN', 'FEV', 'MAR', 'ABR',
    'MAI', 'JUN', 'JUL', 'AGO',
    'SET', 'OUT', 'NOV', 'DEZ',
  ];

  const mes = meses[data.getUTCMonth()];

  const dia = data.getUTCDate()
      .toString()
      .padStart(2, '0');

  await expect(
      card.getByText(new RegExp(`^${mes}\\.?$`, 'i'))
  ).toBeVisible();

  await expect(
      card.getByText(dia, { exact: true })
  ).toBeVisible();
}

// Abre o formulário de edição de uma sessão planejada.
export async function abrirFormularioEdicaoSessao(
    page: Page,
    tituloSessao: string
): Promise<Locator> {
  const card = localizarCardSessaoPlanejada(
      page,
      tituloSessao
  );

  await expect(card).toBeVisible();

  await card.getByRole('button', {
    name: 'Abrir ações',
    exact: true,
  }).click();

  await page.getByRole('menuitem', {
    name: 'Editar sessão',
    exact: true,
  }).click();

  const modal = page.getByRole('dialog', {
    name: 'Editar sessão',
    exact: true,
  });

  await expect(modal).toBeVisible();

  return modal;
}

// Verifica os valores apresentados no formulário.
export async function verificarFormularioSessao(
    modal: Locator,
    dados: DadosFormularioSessao
): Promise<void> {
  await expect(
      modal.getByRole('combobox')
  ).toHaveText(dados.tituloProblema);

  await expect(
      modal.locator('input[type="date"]')
  ).toHaveValue(dados.dataPlanejada);

  await expect(
      modal.getByLabel('Autoavaliação', {
        exact: true,
      })
  ).toBeChecked({
    checked: dados.autoavaliacao,
  });

  await expect(
      modal.getByLabel('Avaliação em pares', {
        exact: true,
      })
  ).toBeChecked({
    checked: dados.avaliacaoPares,
  });

  const rotuloModelo =
      dados.modeloAvaliacao === 'RUBRICAS'
          ? 'Avaliação por rubricas'
          : 'Avaliação direta';

  await expect(
      modal.getByRole('radio', {
        name: rotuloModelo,
        exact: true,
      })
  ).toBeChecked();
}
