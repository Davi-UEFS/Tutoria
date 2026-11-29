import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  avaliarTodosDireto, concluirSessao, configurarComponentes, criarCenario, login, registrarChamada,
  type UsuarioTest,
} from '../support/cenarios.js';

const autenticado = (usuario: UsuarioTest) => ({ headers: { Authorization: `Bearer ${usuario.token}` } });

async function conferirRecusa(resposta: APIResponse, status: number, erro: string) {
  expect(resposta.status()).toBe(status);
  expect(await resposta.json()).toEqual({ erro });
}

async function prepararResultados(request: APIRequestContext, nota: number, texto: string) {
  const cenario = await criarCenario(request, 1, 'DIRETA');
  const [aluno] = cenario.alunos;
  await configurarComponentes(request, cenario, false, false, 'DIRETA');
  await registrarChamada(request, cenario);
  await avaliarTodosDireto(request, cenario, nota);
  const feedback = await request.put(
    `${API_URL}/api/sessoes/${cenario.sessaoId}/feedback/${aluno.id}`,
    { ...autenticado(cenario.tutor), data: { feedbackIndividual: texto } },
  );
  expect(feedback.status()).toBe(204);
  await concluirSessao(request, cenario);

  return {
    ...cenario,
    aluno,
    notaUrl: `${API_URL}/api/alunos/me/sessoes/${cenario.sessaoId}/notas`,
    feedbackUrl: `${API_URL}/api/sessoes/${cenario.sessaoId}/meu-feedback`,
    historicoUrl: `${API_URL}/api/turmas/${cenario.turmaId}/historico-desempenho`,
    sessoesPath: `/aluno/turmas/${cenario.turmaId}/sessoes`,
    historicoPath: `/turmas/${cenario.turmaId}/turma/alunos/${aluno.id}`,
  };
}

test.describe('D04 - Privacidade de notas e feedback', () => {
  test.setTimeout(60_000);

  test('aluno consulta seus resultados e não acessa os da outra turma', async ({ page, request }) => {
    const textoProprio = 'Sua síntese ajudou a organizar as hipóteses.';
    const textoAlheio = 'Sua pesquisa trouxe referências novas ao grupo.';
    const propria = await prepararResultados(request, 8.25, textoProprio);
    const alheia = await prepararResultados(request, 6.75, textoAlheio);
    const aluno = autenticado(propria.aluno);

    const nota = await request.get(propria.notaUrl, aluno);
    await expect(nota).toBeOK();
    expect(await nota.json()).toMatchObject({ sessaoId: propria.sessaoId, notaFinal: 8.25 });

    const feedback = await request.get(propria.feedbackUrl, aluno);
    await expect(feedback).toBeOK();
    expect(await feedback.json()).toMatchObject({ feedbackIndividual: textoProprio, notaSessaoFinal: 8.25 });

    await login(page, propria.aluno);
    await page.goto('/aluno/desempenho');
    await expect(page.getByText('8,3', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('6,8', { exact: true })).toHaveCount(0);

    const linkSessoes = page.getByRole('link', { name: 'Ver sessões tutoriais' });
    await expect(linkSessoes).toHaveAttribute('href', propria.sessoesPath);
    await linkSessoes.click();
    await page.getByRole('button', { name: /Ver feedback individual da sessão/ }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByText(textoProprio, { exact: true })).toBeVisible();
    await expect(dialogo.getByText(textoAlheio, { exact: true })).toHaveCount(0);

    await conferirRecusa(await request.get(alheia.notaUrl, aluno), 409, 'O aluno não possui inscrição ativa nesta turma.');
    await conferirRecusa(await request.get(alheia.feedbackUrl, aluno), 404, 'Participação do aluno nesta sessão não encontrada');

    await page.goto(alheia.sessoesPath);
    await expect(page.getByRole('alert')).toHaveText('Turma não encontrada.');
    await expect(page.getByRole('button', { name: /Ver feedback individual da sessão/ })).toHaveCount(0);
    await expect(page.getByText(textoAlheio, { exact: true })).toHaveCount(0);
  });

  test('tutor consulta o histórico da própria turma e recebe bloqueio para a outra', async ({ page, request }) => {
    const propria = await prepararResultados(request, 8.25, 'Organizou a discussão do grupo.');
    const alheia = await prepararResultados(request, 6.75, 'Relacionou a teoria ao problema.');
    const tutor = autenticado(propria.tutor);

    const historico = await request.get(propria.historicoUrl, tutor);
    await expect(historico).toBeOK();
    expect(await historico.json()).toMatchObject({
      turmaId: propria.turmaId,
      alunos: [{
        alunoId: propria.aluno.id,
        notasDaTurma: { historico: [{ sessaoId: propria.sessaoId, notaFinal: 8.25 }] },
      }],
    });
    await conferirRecusa(await request.get(alheia.historicoUrl, tutor), 403, 'O usuário não é tutor desta turma.');

    await login(page, propria.tutor);
    await page.goto(propria.historicoPath);
    const secao = page.getByRole('region', { name: 'Histórico de desempenho do aluno' });
    await expect(secao.getByText(propria.aluno.nome, { exact: true })).toBeVisible();
    await expect(secao.getByTitle('Nota final da sessão')).toHaveText('8,25');

    await page.goto(`/turmas/${propria.turmaId}/turma/alunos/${alheia.aluno.id}`);
    await expect(page.getByText('Aluno não encontrado nesta turma.', { exact: true })).toBeVisible();
    await expect(secao).toHaveCount(0);

    await page.goto(alheia.historicoPath);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(secao).toHaveCount(0);
    await expect(page.getByText(alheia.aluno.nome, { exact: true })).toHaveCount(0);
  });
});
