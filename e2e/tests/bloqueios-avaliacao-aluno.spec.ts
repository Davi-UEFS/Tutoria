import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  avaliarTodosDireto,
  concluirSessao,
  configurarComponentes,
  criarCenario,
  criarUsuario,
  login,
  registrarChamada,
  type Cenario,
  type UsuarioTest,
} from '../support/cenarios.js';
import { liberarAvaliacoes } from '../support/avaliacoes.js';

function botaoEnviar(page: Page) {
  return page.getByRole('button', { name: 'Enviar autoavaliação', exact: true });
}

async function abrirAvaliacao(page: Page, aluno: UsuarioTest, cenario: Cenario) {
  await login(page, aluno);
  await page.goto(`/aluno/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/avaliar`);
}

async function conferirSemAutoavaliacoes(request: APIRequestContext, cenario: Cenario) {
  const resposta = await request.get(
    `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/autoavaliacao/todas`,
    { headers: { Authorization: `Bearer ${cenario.tutor.token}` } },
  );
  await expect(resposta).toBeOK();
  expect((await resposta.json()).autoavaliacoes).toEqual([]);
}

async function prepararAutoavaliacaoAberta(request: APIRequestContext) {
  const cenario = await criarCenario(request, 1, 'DIRETA');
  await configurarComponentes(request, cenario, true, false, 'DIRETA');
  await registrarChamada(request, cenario);
  await avaliarTodosDireto(request, cenario);
  await liberarAvaliacoes(request, cenario.tutor.token, cenario.sessaoId, true, false);
  return cenario;
}

test.describe('D03 - Bloqueios de avaliação do aluno', () => {
  test('impede o envio em sessão planejada', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await registrarChamada(request, cenario);
    const resposta = await request.put(`${API_URL}/api/sessoes`, {
      headers: { Authorization: `Bearer ${cenario.tutor.token}` },
      data: {
        sessao: cenario.sessaoId,
        problema: cenario.problemaId,
        dataPlanejada: cenario.dataPlanejada,
        status: 'PLANEJADA',
        autoavaliacao: true,
        avaliacaoPares: true,
        modeloAvaliacao: cenario.modeloAvaliacao,
      },
    });
    await expect(resposta).toBeOK();

    await abrirAvaliacao(page, cenario.alunos[0], cenario);
    await expect(page.getByText(/Esta sessão não está em andamento/)).toBeVisible();
    await expect(botaoEnviar(page)).toHaveCount(0);
    await conferirSemAutoavaliacoes(request, cenario);
  });

  test('impede o envio ao abrir uma sessão já concluída', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1, 'DIRETA');
    await registrarChamada(request, cenario);
    await avaliarTodosDireto(request, cenario);
    await concluirSessao(request, cenario);

    await abrirAvaliacao(page, cenario.alunos[0], cenario);
    await expect(page.getByText(/Esta sessão não está em andamento/)).toBeVisible();
    await expect(botaoEnviar(page)).toHaveCount(0);
    await conferirSemAutoavaliacoes(request, cenario);
  });

  test('impede o envio com autoavaliação e pares desabilitados', async ({ page, request }) => {
    const cenario = await criarCenario(request, 2);
    await configurarComponentes(request, cenario, false, false, cenario.modeloAvaliacao);
    await registrarChamada(request, cenario);

    await abrirAvaliacao(page, cenario.alunos[0], cenario);
    await expect(page.getByText('A sessão não permite autoavaliação ou avaliação em pares.')).toBeVisible();
    await expect(botaoEnviar(page)).toHaveCount(0);
    await conferirSemAutoavaliacoes(request, cenario);
  });

  test('impede o envio de aluno ausente na chamada', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await registrarChamada(request, cenario, [{ presente: false }]);

    await abrirAvaliacao(page, cenario.alunos[0], cenario);
    await expect(page.getByText(/Você consta como ausente nesta sessão/)).toBeVisible();
    await expect(botaoEnviar(page)).toHaveCount(0);
    await conferirSemAutoavaliacoes(request, cenario);
  });

  test('impede que aluno sem inscrição abra o formulário', async ({ page, request }) => {
    const cenario = await criarCenario(request, 1);
    await registrarChamada(request, cenario);
    const alunoExterno = await criarUsuario(request, 'aluno');

    await abrirAvaliacao(page, alunoExterno, cenario);
    await expect(page.getByRole('alert')).toHaveText('Turma não encontrada.');
    await expect(botaoEnviar(page)).toHaveCount(0);
    await conferirSemAutoavaliacoes(request, cenario);
  });

  test('atualiza o formulário aberto quando o tutor conclui a sessão', async ({ page, request }) => {
    test.setTimeout(60_000);
    const cenario = await prepararAutoavaliacaoAberta(request);
    await abrirAvaliacao(page, cenario.alunos[0], cenario);

    await page.getByRole('slider').press('End');
    await expect(botaoEnviar(page)).toBeEnabled();
    await concluirSessao(request, cenario);

    await expect(page.getByText(/Esta sessão não está em andamento/)).toBeVisible({ timeout: 15_000 });
    await expect(botaoEnviar(page)).toHaveCount(0);
    await conferirSemAutoavaliacoes(request, cenario);
  });

  test('recusa o envio quando o tutor conclui a sessão com o formulário aberto', async ({ page, request, browser }) => {
    test.setTimeout(60_000);
    const cenario = await prepararAutoavaliacaoAberta(request);
    await abrirAvaliacao(page, cenario.alunos[0], cenario);

    await page.getByRole('slider').press('End');
    await expect(botaoEnviar(page)).toBeEnabled();
    const rotaMinhasAvaliacoes = `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/minhas`;
    const rotaSessao = `${API_URL}/api/sessoes/${cenario.sessaoId}`;
    const autenticacaoAluno = { headers: { Authorization: `Bearer ${cenario.alunos[0].token}` } };
    const [consultaAtiva, consultaSessaoAtiva] = await Promise.all([
      request.get(rotaMinhasAvaliacoes, autenticacaoAluno),
      request.get(rotaSessao, autenticacaoAluno),
    ]);
    await expect(consultaAtiva).toBeOK();
    await expect(consultaSessaoAtiva).toBeOK();
    const minhasAvaliacoesAtivas = await consultaAtiva.json();
    const sessaoAtiva = await consultaSessaoAtiva.json();
    expect(sessaoAtiva.status).toBe('EM_ANDAMENTO');

    // Simula um formulário que ainda não recebeu as atualizações de leitura.
    // O PUT de autoavaliação continua usando a API real após a conclusão.
    await page.route(
      `**/api/sessoes/${cenario.sessaoId}/avaliacoes/minhas`,
      route => route.fulfill({ json: minhasAvaliacoesAtivas }),
    );
    await page.route(rotaSessao, route => route.fulfill({ json: sessaoAtiva }));

    const contextoTutor = await browser.newContext();
    try {
      const tutor = await contextoTutor.newPage();
      await login(tutor, cenario.tutor);
      await tutor.goto(`/turmas/${cenario.turmaId}/sessoes/${cenario.sessaoId}/revisao`);
      await tutor.getByRole('button', { name: 'Confirmar notas e concluir sessão' }).click();
      await expect(tutor).toHaveURL(`/turmas/${cenario.turmaId}/sessoes`);
    } finally {
      await contextoTutor.close();
    }

    await expect(botaoEnviar(page)).toBeEnabled();
    const rotaAutoavaliacao = `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/autoavaliacao`;
    const [resposta] = await Promise.all([
      page.waitForResponse(response => response.url() === rotaAutoavaliacao && response.request().method() === 'PUT'),
      botaoEnviar(page).click(),
    ]);
    expect(resposta.status()).toBe(409);
    await expect(page.getByText('A sessão não está em andamento', { exact: true })).toBeVisible();
    await conferirSemAutoavaliacoes(request, cenario);
  });
});
