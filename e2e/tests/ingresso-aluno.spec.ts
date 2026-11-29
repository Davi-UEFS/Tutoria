import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';

const rotaTurmas = '/aluno/turmas';
const rotaInscricao = '/api/turmas/inscricao';

async function criarUsuario(request: APIRequestContext, perfil: 'aluno' | 'tutor') {
  const resposta = await request.post(`${API_URL}/api/test-support/${perfil}`);
  await expect(resposta).toBeOK();
  const usuario: { senha: string; token: string } = await resposta.json();
  return { senha: usuario.senha, headers: { Authorization: `Bearer ${usuario.token}` } };
}

async function prepararTurma(request: APIRequestContext) {
  const tutor = await criarUsuario(request, 'tutor');
  const resposta = await request.post(`${API_URL}/api/test-support/turma2problemas2sessoes`, {
    headers: tutor.headers,
  });
  await expect(resposta).toBeOK();
  const turma: { turmaId: string; turmaNome: string; codigoConvite: string } = await resposta.json();
  return { ...turma, headers: tutor.headers };
}

async function entrarComoAluno(page: Page, request: APIRequestContext) {
  const aluno = await criarUsuario(request, 'aluno');
  // O DTO de test-support troca e-mail e matrícula. O perfil contém o e-mail persistido.
  const perfil = await request.get(`${API_URL}/api/usuarios/me`, { headers: aluno.headers });
  await expect(perfil).toBeOK();
  const { email } = await perfil.json();
  await page.goto('/login');
  await page.getByPlaceholder('nome@exemplo.com').fill(email);
  await page.getByPlaceholder('Digite sua senha').fill(aluno.senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(rotaTurmas);
  await page.getByRole('button', { name: 'Fechar tutorial' }).click();
  return aluno.headers;
}

async function enviarConvite(page: Page) {
  const resposta = page.waitForResponse(response =>
    response.url() === `${API_URL}${rotaInscricao}` && response.request().method() === 'POST',
  );
  await page.getByRole('dialog').getByRole('button', { name: 'Entrar', exact: true }).click();
  return resposta;
}

async function ingressarPorCodigo(page: Page, codigo: string) {
  await page.getByRole('button', { name: 'Adicionar turma' }).click();
  await page.getByRole('dialog').getByPlaceholder('Ex: AFF36B').fill(codigo);
  return enviarConvite(page);
}

async function conferirInscricoes(
  request: APIRequestContext,
  headers: Record<string, string>,
  turmasEsperadas: string[],
) {
  const resposta = await request.get(`${API_URL}/api/me/turmas?ativa=true`, { headers });
  await expect(resposta).toBeOK();
  const pagina: { totalElements: number; content: { turma_id: string }[] } = await resposta.json();
  expect(pagina.totalElements).toBe(turmasEsperadas.length);
  expect(pagina.content.map(inscricao => inscricao.turma_id)).toEqual(turmasEsperadas);
}

test.describe('D01 - Ingresso do aluno', () => {
  test('ingressa por código e mantém a turma após recarregar', async ({ page, request }) => {
    const turma = await prepararTurma(request);
    const aluno = await entrarComoAluno(page, request);

    expect((await ingressarPorCodigo(page, turma.codigoConvite)).status()).toBe(201);
    const cartao = page.getByRole('heading', { name: turma.turmaNome, exact: true });
    await expect(cartao).toHaveCount(1);
    await page.reload();
    await expect(cartao).toBeVisible();
    await conferirInscricoes(request, aluno, [turma.turmaId]);
  });

  test('ingressa pelo link gerado para a turma', async ({ page, request }) => {
    const turma = await prepararTurma(request);
    const aluno = await entrarComoAluno(page, request);
    const detalhes = await request.get(`${API_URL}/api/turmas/${turma.turmaId}`, {
      headers: turma.headers,
    });
    await expect(detalhes).toBeOK();
    const { linkAcesso } = await detalhes.json();
    // Abre no frontend do runner mesmo quando a API anuncia outro host.
    const link = new URL(linkAcesso);
    await page.goto(link.pathname + link.search);
    await expect(page.getByRole('dialog').getByPlaceholder('Ex: AFF36B')).toHaveValue(turma.codigoConvite);

    expect((await enviarConvite(page)).status()).toBe(201);
    await expect(page).toHaveURL(rotaTurmas);
    await expect(page.getByRole('heading', { name: turma.turmaNome, exact: true })).toBeVisible();
    await conferirInscricoes(request, aluno, [turma.turmaId]);
  });

  test('rejeita código inválido sem criar inscrição', async ({ page, request }) => {
    const aluno = await entrarComoAluno(page, request);

    expect((await ingressarPorCodigo(page, 'ABC-12')).status()).toBe(404);
    await expect(page.getByRole('alert')).toHaveText('Código inválido');
    await conferirInscricoes(request, aluno, []);
  });

  test('rejeita convite de turma inativa', async ({ page, request }) => {
    const turma = await prepararTurma(request);
    const inativacao = await request.delete(`${API_URL}/api/turmas/${turma.turmaId}`, {
      headers: turma.headers,
    });
    expect(inativacao.status()).toBe(204);
    const aluno = await entrarComoAluno(page, request);

    expect((await ingressarPorCodigo(page, turma.codigoConvite)).status()).toBe(409);
    await expect(page.getByRole('alert')).toHaveText('Turma desativada');
    await conferirInscricoes(request, aluno, []);
  });

  test('rejeita ingresso repetido e mantém uma única inscrição', async ({ page, request }) => {
    const turma = await prepararTurma(request);
    const aluno = await entrarComoAluno(page, request);

    expect((await ingressarPorCodigo(page, turma.codigoConvite)).status()).toBe(201);
    const cartao = page.getByRole('heading', { name: turma.turmaNome, exact: true });
    await expect(cartao).toBeVisible();
    expect((await ingressarPorCodigo(page, turma.codigoConvite)).status()).toBe(409);
    await expect(page.getByRole('alert')).toHaveText('Aluno já presente nesta turma');
    await expect(cartao).toHaveCount(1);
    await conferirInscricoes(request, aluno, [turma.turmaId]);
  });
});
