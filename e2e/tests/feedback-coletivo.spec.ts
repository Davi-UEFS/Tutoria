import { expect, test, type APIRequestContext } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  avaliarTodosDireto, concluirSessao, configurarComponentes, criarCenario, login, registrarChamada,
  type Cenario, type UsuarioTest,
} from '../support/cenarios.js';

const autenticado = (usuario: UsuarioTest) => ({ headers: { Authorization: `Bearer ${usuario.token}` } });

async function concluirComNotas(request: APIRequestContext, cenario: Cenario, nota: number) {
  await configurarComponentes(request, cenario, false, false, 'DIRETA');
  await registrarChamada(request, cenario);
  await avaliarTodosDireto(request, cenario, nota);
  await concluirSessao(request, cenario);
}

test('D07 - publica um único feedback coletivo depois de concluir as sessões', async ({ page, request, browser }) => {
  test.setTimeout(90_000);
  const cenario = await criarCenario(request, 2, 'DIRETA');
  const [aluno, colega] = cenario.alunos;
  const rotaProblema = `/turmas/${cenario.turmaId}/problemas/${cenario.problemaId}`;
  const rotaFeedback = `${API_URL}/api/problemas/${cenario.problemaId}/feedback-coletivo`;
  const texto = 'O grupo conectou as hipóteses aos dados e pode aprofundar a discussão na próxima sessão.';
  const textoDuplicado = 'Este segundo feedback não deve substituir o original.';
  const bloqueio = 'Não é possível realizar o feedback. Conclua todas as sessões primeiro.';

  const sessoes = await request.get(`${API_URL}/api/problemas/${cenario.problemaId}/sessoes`, autenticado(cenario.tutor));
  expect(sessoes.status()).toBe(200);
  const { content }: { content: { id: string; dataPlanejada: string; status: string }[] } = await sessoes.json();
  const pendente = content.find(sessao => sessao.id !== cenario.sessaoId && sessao.status === 'PLANEJADA');
  expect(content).toHaveLength(2);
  if (!pendente) throw new Error('A pré-condição exige uma segunda sessão planejada');

  await concluirComNotas(request, cenario, 8);
  await login(page, cenario.tutor);
  await expect(page).toHaveURL('/professor/turmas');
  await page.goto(rotaProblema);
  const painel = page.getByRole('region', { name: 'Feedback Coletivo', exact: true });
  const publicar = painel.getByRole('button', { name: 'Realizar feedback', exact: true });
  await expect(painel.getByText(bloqueio, { exact: true })).toBeVisible();
  await expect(publicar).toHaveCount(0);

  const antecipado = await request.post(rotaFeedback, {
    ...autenticado(cenario.tutor), data: { texto },
  });
  expect(antecipado.status()).toBe(409);
  expect(await antecipado.json()).toEqual({ erro: bloqueio });

  await concluirComNotas(request, { ...cenario, sessaoId: pendente.id, dataPlanejada: pendente.dataPlanejada }, 6);
  await page.reload();
  await publicar.click();
  const dialogo = page.getByRole('dialog', { name: 'Realizar feedback coletivo' });
  await dialogo.getByRole('textbox', { name: 'Feedback coletivo' }).fill(texto);
  const [publicacao] = await Promise.all([
    page.waitForResponse(resposta => resposta.url() === rotaFeedback && resposta.request().method() === 'POST'),
    dialogo.getByRole('button', { name: 'Salvar feedback' }).click(),
  ]);
  expect(publicacao.status()).toBe(201);
  await expect(dialogo).toBeHidden();
  await expect(painel.getByText(texto, { exact: true })).toBeVisible();
  await expect(publicar).toHaveCount(0);

  const duplicado = await request.post(rotaFeedback, {
    ...autenticado(cenario.tutor), data: { texto: textoDuplicado },
  });
  expect(duplicado.status()).toBe(409);
  expect(await duplicado.json()).toEqual({ erro: 'Já existe feedback coletivo registrado para este problema.' });

  const consulta = await request.get(rotaFeedback, autenticado(colega));
  expect(consulta.status()).toBe(200);
  expect(await consulta.json()).toMatchObject({ todasSessoesConcluidas: true, texto });

  const paginaAluno = await browser.newPage();
  try {
    await login(paginaAluno, aluno);
    await expect(paginaAluno).toHaveURL('/aluno/turmas');
    await paginaAluno.goto(`/aluno${rotaProblema}`);
    await expect(paginaAluno.getByText('Feedback Coletivo', { exact: true })).toBeVisible();
    await expect(paginaAluno.getByText(texto, { exact: true })).toBeVisible();
    await expect(paginaAluno.getByText(textoDuplicado, { exact: true })).toHaveCount(0);
  } finally {
    await paginaAluno.close();
  }
});
