import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { criarUsuario } from '../support/usuarios.js';
import {
  realizarLogin,
  autenticarAdmin,
} from '../support/autenticacao.js';
import { criarModelo } from '../support/modelos.js';
import { API_URL } from '../support/ambiente.js';

test('B01 - tutor cria turma com configurações válidas', async ({
                                                                  page,
                                                                  request,
                                                                }) => {
  test.setTimeout(60_000);
  // ==============================
  // 1. PREPARAÇÃO (Arrange)
  // ==============================

  const tutor = await criarUsuario(request, 'tutor');
  const tokenAdmin = await autenticarAdmin(request);
  const modelo = await criarModelo(request, tokenAdmin);

  const nomeTurma = `Turma E2E B01 ${randomUUID().slice(0, 8)}`;
  const disciplina = 'Algoritmos E2E';

  const inicio = new Date();
  const fim = new Date(inicio);
  fim.setDate(fim.getDate() + 120);

  const formatarData = (data: Date) =>
      data.toISOString().slice(0, 10);

  const dataInicio = formatarData(inicio);
  const dataFim = formatarData(fim);

  const headers = {
    Authorization: `Bearer ${tutor.token}`,
  };

  await realizarLogin(page, tutor);
  await expect(page).toHaveURL('/professor/turmas');

  // ==============================
  // 2. EXECUÇÃO (Act)
  // ==============================

  await page.getByRole('button', {
    name: 'Criar nova sala',
    exact: true,
  }).click();

  // Dados básicos
  await page.getByPlaceholder('EXA 616 - T01')
      .fill(nomeTurma);

  await page.getByPlaceholder('EX: Algoritmos e Programação I')
      .fill(disciplina);

  await page.getByPlaceholder('60').fill('60');

  await page.locator('input[type="date"]').nth(0)
      .fill(dataInicio);

  await page.locator('input[type="date"]').nth(1)
      .fill(dataFim);

  // Seleciona o modelo estrutural
  await page.getByRole('combobox').click();

  await page.getByRole('option', {
    name: `${modelo.nome} (${modelo.codigoDisciplina})`,
    exact: true,
  }).click();

  // Personaliza os critérios
  await page.getByLabel('Peso Participação', {
    exact: true,
  }).fill('50');

  await page.getByLabel('Peso Colaboração', {
    exact: true,
  }).fill('30');

  await page.getByLabel('Peso Entrega', {
    exact: true,
  }).fill('20');

  // Configura o bônus
  await page.getByLabel('Máximo (pontos)').fill('1.5');

  // Configura os pesos das fontes de avaliação
  await page.getByLabel('Tutor (%)', {
    exact: true,
  }).fill('50');

  await page.getByLabel('Autoavaliação (%)', {
    exact: true,
  }).fill('25');

  await page.getByLabel('Pares (%)', {
    exact: true,
  }).fill('25');

  await expect(
      page.getByText('Soma dos pesos da avaliação: 100%', {
        exact: true,
      })
  ).toBeVisible();

  // Confere os critérios antes do envio
  await expect(
      page.getByLabel('Peso Participação', { exact: true })
  ).toHaveValue('50');

  await expect(
      page.getByLabel('Peso Colaboração', { exact: true })
  ).toHaveValue('30');

  await expect(
      page.getByLabel('Peso Entrega', { exact: true })
  ).toHaveValue('20');

  const botaoCriar = page.getByRole('button', {
    name: 'Criar',
    exact: true,
  });

  await expect(botaoCriar).toBeEnabled();

  // Monitora a requisição disparada pelo formulário
  const respostaCriacao = page.waitForResponse(response => {
    const url = new URL(response.url());

    return (
        url.origin === API_URL &&
        url.pathname === '/api/turmas' &&
        response.request().method() === 'POST'
    );
  });

  // Criação realizada pela interface
  await botaoCriar.click();

  const resposta = await respostaCriacao;

  expect(resposta.status()).toBe(201);

  const turmaCriada = await resposta.json();

  expect(turmaCriada.id).toBeTruthy();

  // ==============================
  // 3. VERIFICAÇÃO (Assert)
  // ==============================

  // Verifica se a turma aparece na listagem
  await page.goto('/professor/turmas');

  await expect(
      page.getByText(nomeTurma, { exact: true })
  ).toBeVisible();

  // Recarrega para verificar a persistência
  await page.reload({
    waitUntil: 'domcontentloaded',
  });

  await expect(
      page.getByText(nomeTurma, { exact: true })
  ).toBeVisible();

  // Consulta os dados persistidos no backend
  const consultaTurma = await request.get(
      `${API_URL}/api/turmas/${turmaCriada.id}`,
      { headers }
  );

  await expect(consultaTurma).toBeOK();

  const turmaPersistida = await consultaTurma.json();

  expect(turmaPersistida).toMatchObject({
    id: turmaCriada.id,
    nome: nomeTurma,
    nomeDisciplina: disciplina,
    professorNome: tutor.nome,
    dataInicioPeriodo: dataInicio,
    dataFimPeriodo: dataFim,
    cargaHoraria: 60,
    ativa: true,
    bloqueada: false,
    autoavaliacao: true,
    avaliacaoPares: true,
    bonusPapelMaximo: 1.5,
    modeloId: modelo.id,
  });

  // Verifica os pesos das fontes de avaliação
  expect(turmaPersistida.pesoTutor).toBe(50);
  expect(turmaPersistida.pesoAutovaliacao).toBe(25);
  expect(turmaPersistida.pesoAvaliacaoPares).toBe(25);

  // Verifica os dados de convite
  expect(turmaPersistida.codigoConvite).toEqual(
      expect.any(String)
  );

  expect(turmaPersistida.codigoConvite.trim()).not.toBe('');

  expect(turmaPersistida.linkAcesso).toEqual(
      expect.any(String)
  );

  expect(turmaPersistida.linkAcesso.trim()).not.toBe('');

  // Consulta os critérios persistidos
  const consultaCriterios = await request.get(
      `${API_URL}/api/turmas/${turmaCriada.id}/configuracao-avaliacao`,
      { headers }
  );

  await expect(consultaCriterios).toBeOK();

  const criterios = await consultaCriterios.json();

  expect(criterios).toHaveLength(3);

  expect(criterios).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          nome: 'Participação',
          peso: 50,
        }),
        expect.objectContaining({
          nome: 'Colaboração',
          peso: 30,
        }),
        expect.objectContaining({
          nome: 'Entrega',
          peso: 20,
        }),
      ])
  );

  // Verifica se as rubricas foram vinculadas
  for (const criterio of criterios) {
    expect(criterio.rubricas).toHaveLength(5);
  }
});