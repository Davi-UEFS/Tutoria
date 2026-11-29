import {
  expect,
  type Page,
  type APIRequestContext,
  type Locator,
  type Response,
} from '@playwright/test';

import { randomUUID } from 'node:crypto';
import { API_URL } from './ambiente.js';
import { criarUsuario } from './usuarios.js';
import { autenticarAdmin, realizarLogin } from './autenticacao.js';
import { criarModelo, type ModeloTeste } from './modelos.js';

export interface DadosTurma {
  nome: string;
  disciplina: string;
  cargaHoraria: string;
  dataInicio: string;
  dataFim: string;
}

// Gera dados exclusivos para cada teste
export function gerarDadosTurma(cenario: string): DadosTurma {
  const inicio = new Date();
  const fim = new Date(inicio);

  fim.setDate(fim.getDate() + 120);

  const formatarData = (data: Date) =>
      data.toISOString().slice(0, 10);

  return {
    nome: `Turma E2E ${cenario} ${randomUUID().slice(0, 8)}`,
    disciplina: 'Algoritmos E2E',
    cargaHoraria: '60',
    dataInicio: formatarData(inicio),
    dataFim: formatarData(fim),
  };
}

// Navega até o formulário de criação
export async function abrirFormularioTurma(
    page: Page
): Promise<void> {
  await page.goto('/professor/turmas');

  await page.getByRole('button', {
    name: 'Criar nova sala',
    exact: true,
  }).click();
}

// Retorna o locator do botão de criação
export function obterBotaoCriar(page: Page): Locator {
  return page.getByRole('button', {
    name: 'Criar',
    exact: true,
  });
}

// Preenche os dados básicos
export async function preencherDadosBasicosTurma(
    page: Page,
    dados: DadosTurma
): Promise<void> {
  await page.getByPlaceholder('EXA 616 - T01')
      .fill(dados.nome);

  await page.getByPlaceholder('EX: Algoritmos e Programação I')
      .fill(dados.disciplina);

  await page.getByPlaceholder('60')
      .fill(dados.cargaHoraria);

  await page.locator('input[type="date"]').nth(0)
      .fill(dados.dataInicio);

  await page.locator('input[type="date"]').nth(1)
      .fill(dados.dataFim);
}

// Seleciona o modelo estrutural
export async function selecionarModeloTurma(
    page: Page,
    modelo: ModeloTeste
): Promise<void> {
  await page.getByRole('combobox').click();

  await page.getByRole('option', {
    name: `${modelo.nome} (${modelo.codigoDisciplina})`,
    exact: true,
  }).click();
}

// Configura os pesos das fontes de avaliação
export async function preencherPesosAvaliacao(
    page: Page,
    tutor = '50',
    autoavaliacao = '25',
    pares = '25'
): Promise<void> {
  await page.getByLabel('Tutor (%)', {
    exact: true,
  }).fill(tutor);

  await page.getByLabel('Autoavaliação (%)', {
    exact: true,
  }).fill(autoavaliacao);

  await page.getByLabel('Pares (%)', {
    exact: true,
  }).fill(pares);
}

// Configura os pesos dos critérios
export async function preencherPesosCriterios(
    page: Page,
    participacao: string,
    colaboracao: string,
    entrega: string
): Promise<void> {
  await page.getByLabel('Peso Participação', {
    exact: true,
  }).fill(participacao);

  await page.getByLabel('Peso Colaboração', {
    exact: true,
  }).fill(colaboracao);

  await page.getByLabel('Peso Entrega', {
    exact: true,
  }).fill(entrega);
}

// Preenche o formulário com dados válidos
export async function preencherFormularioTurma(
    page: Page,
    dados: DadosTurma,
    modelo: ModeloTeste
): Promise<void> {
  await preencherDadosBasicosTurma(page, dados);
  await selecionarModeloTurma(page, modelo);

  await page.getByLabel('Máximo (pontos)').fill('1.5');

  await preencherPesosAvaliacao(page);

  await expect(obterBotaoCriar(page)).toBeEnabled();
}

// Prepara os recursos necessários para cada teste
export async function prepararCenarioTurma(
    page: Page,
    request: APIRequestContext,
    cenario: string
) {
  const tutor = await criarUsuario(request, 'tutor');
  const tokenAdmin = await autenticarAdmin(request);
  const modelo = await criarModelo(request, tokenAdmin);
  const dados = gerarDadosTurma(cenario);

  await realizarLogin(page, tutor);
  await expect(page).toHaveURL('/professor/turmas');

  await abrirFormularioTurma(page);

  return { tutor, modelo, dados };
}

// Prepara um formulário completamente válido
export async function prepararFormularioValido(
    page: Page,
    request: APIRequestContext,
    cenario: string
) {
  const contexto = await prepararCenarioTurma(
      page,
      request,
      cenario
  );

  await preencherFormularioTurma(
      page,
      contexto.dados,
      contexto.modelo
  );

  return contexto;
}

// Envia o formulário pela interface e captura a resposta
export async function enviarFormularioTurma(
    page: Page
): Promise<Response> {
  const respostaCriacao = page.waitForResponse(response => {
    const url = new URL(response.url());

    return (
        url.origin === API_URL &&
        url.pathname === '/api/turmas' &&
        response.request().method() === 'POST'
    );
  });

  await obterBotaoCriar(page).click();

  return await respostaCriacao;
}

// Consulta a quantidade de turmas persistidas do tutor
export async function verificarQuantidadeTurmas(
    request: APIRequestContext,
    token: string,
    quantidadeEsperada: number
): Promise<void> {
  const resposta = await request.get(
      `${API_URL}/api/turmas/minhas-turmas`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
  );

  await expect(resposta).toBeOK();

  const turmas = await resposta.json();

  expect(turmas.totalElements).toBe(quantidadeEsperada);
}

// Verifica a validação nativa de um campo obrigatório
export async function verificarCampoObrigatorio(
    page: Page,
    input: Locator
): Promise<void> {
  await input.clear();

  await obterBotaoCriar(page).click();

  const campoAusente = await input.evaluate(
      (elemento: HTMLInputElement) =>
          elemento.validity.valueMissing
  );

  expect(campoAusente).toBe(true);
}

export interface TurmaTeste {
  id: string;
  nome: string;
  nomeDisciplina: string;
  codigoConvite: string;
  linkAcesso: string;
  dataInicioPeriodo: string;
  dataFimPeriodo: string;
  ativa: boolean;
}

export async function criarTurma(
    request: APIRequestContext,
    tokenTutor: string,
    modelo: ModeloTeste,
    dados: DadosTurma
): Promise<TurmaTeste> {
  const resposta = await request.post(`${API_URL}/api/turmas`, {
    headers: {
      Authorization: `Bearer ${tokenTutor}`,
    },
    data: {
      nome: dados.nome,
      nomeDisciplina: dados.disciplina,
      dataInicioPeriodo: dados.dataInicio,
      dataFimPeriodo: dados.dataFim,
      cargaHoraria: Number(dados.cargaHoraria),
      professorId: null,
      modeloEstruturalId: modelo.id,

      criteriosConfigurados: modelo.criterios.map(criterio => ({
        criterioModeloId: criterio.id,
        peso: criterio.pesoPadrao,
        ehBonus: false,
      })),

      pesoTutor: 50,
      pesoAutovaliacao: 25,
      pesoAvaliacaoPares: 25,
      bonusPapelMaximo: 1.5,
      autoavaliacao: true,
      avaliacaoPares: true,
    },
  });

  expect(resposta.status()).toBe(201);

  const turma: TurmaTeste = await resposta.json();

  expect(turma.id).toBeTruthy();

  return turma;
}

export async function prepararTurma(
    request: APIRequestContext,
    cenario: string
) {
  const tutor = await criarUsuario(request, 'tutor');

  const tokenAdmin = await autenticarAdmin(request);

  const modelo = await criarModelo(request, tokenAdmin);

  const dados = gerarDadosTurma(cenario);

  const turma = await criarTurma(
      request,
      tutor.token,
      modelo,
      dados
  );

  return {
    tutor,
    modelo,
    dados,
    turma,
  };
}