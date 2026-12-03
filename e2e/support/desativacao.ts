import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL } from './ambiente.js';
import { esperarResposta } from './interface.js';
import { autorizacao, type UsuarioTeste } from './usuarios-caso1.js';

export async function abrirDesativacaoNoPerfil(page: Page): Promise<void> {
  await page.goto('/perfil', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Desativar minha conta', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Desativar conta?', exact: true })).toBeVisible();
}

// A preparação de conta inativa também percorre o fluxo real de tutor/aluno.
export async function desativarPeloPerfil(page: Page, nome: string): Promise<void> {
  await abrirDesativacaoNoPerfil(page);
  const dialogo = page.getByRole('dialog');
  const confirmar = dialogo.getByRole('button', { name: 'Confirmar desativação', exact: true });
  await expect(confirmar).toBeDisabled();
  await dialogo.getByRole('textbox', { name: 'Nome da conta' }).fill(nome);
  await expect(confirmar).toBeEnabled();
  const resposta = esperarResposta(page, '/api/usuarios/me', 'DELETE');
  await confirmar.click();
  expect((await resposta).status(), 'Desativação pelo Perfil').toBe(204);
  await conferirSessaoEncerrada(page);
}

export async function pesquisarTutor(page: Page, tutor: Pick<UsuarioTeste, 'nome'>): Promise<void> {
  await page.goto('/admin/tutores', { waitUntil: 'domcontentloaded' });
  const resposta = page.waitForResponse(resposta => {
    const url = new URL(resposta.url());
    return url.origin === API_URL && url.pathname === '/api/usuarios/tutores'
      && url.searchParams.get('nome') === tutor.nome && resposta.request().method() === 'GET';
  });
  await page.getByPlaceholder('Pesquisar tutor...', { exact: true }).fill(tutor.nome);
  expect((await resposta).status()).toBe(200);
}

export async function abrirExclusaoTutor(page: Page, tutor: Pick<UsuarioTeste, 'nome'>): Promise<void> {
  await pesquisarTutor(page, tutor);
  await page.getByRole('button', { name: `Excluir ${tutor.nome}`, exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText(tutor.nome);
}

export async function excluirTutorPelaInterface(page: Page, tutor: Pick<UsuarioTeste, 'id' | 'nome'>): Promise<void> {
  await abrirExclusaoTutor(page, tutor);
  const resposta = esperarResposta(page, `/api/usuarios/${tutor.id}`, 'DELETE');
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir', exact: true }).click();
  expect((await resposta).status(), 'Exclusão de tutor pelo administrador').toBe(204);
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByText('Nenhum tutor encontrado.', { exact: true })).toBeVisible();
  await pesquisarTutor(page, tutor);
  await expect(page.getByText('Nenhum tutor encontrado.', { exact: true })).toBeVisible();
}

export async function conferirSessaoEncerrada(page: Page): Promise<void> {
  await expect(page).toHaveURL('/login');
  expect(await page.evaluate(() => [localStorage.getItem('@token'), localStorage.getItem('@user')])).toEqual([null, null]);
}

export async function conferirSoftDelete(
  request: APIRequestContext,
  admin: Pick<UsuarioTeste, 'token'>,
  usuario: UsuarioTeste,
): Promise<void> {
  const headers = autorizacao(admin);
  const caminho = `/api/usuarios/${usuario.id}`;
  const preservado = await request.get(`${API_URL}${caminho}`, { headers, params: { incluirInativos: true } });
  expect(preservado.status(), 'O registro do usuário deve continuar existindo').toBe(200);
  expect(await preservado.json()).toMatchObject({
    id: usuario.id, nome: usuario.nome, email: usuario.email, matricula: usuario.matricula,
    ativo: false, fotoPerfilUrl: null,
  });
  expect((await request.get(`${API_URL}${caminho}`, { headers })).status()).toBe(404);

  const listagem = usuario.tipo === 'TUTOR' ? '/api/usuarios/tutores' : '/api/usuarios/alunos';
  for (const incluirInativos of [false, true]) {
    const resposta = await request.get(`${API_URL}${listagem}`, {
      headers, params: { nome: usuario.nome, incluirInativos },
    });
    expect(resposta.status()).toBe(200);
    const pagina = await resposta.json();
    expect(pagina.totalElements).toBe(incluirInativos ? 1 : 0);
    if (incluirInativos) expect(pagina.content[0]).toMatchObject({ id: usuario.id, ativo: false });
  }
  expect((await request.get(`${API_URL}/api/usuarios/me`, { headers: autorizacao(usuario) })).status(),
    'O token anterior à desativação deve perder acesso').toBe(401);
}

export async function conferirLoginInativo(page: Page, usuario: UsuarioTeste): Promise<void> {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('nome@exemplo.com').fill(usuario.email);
  await page.getByPlaceholder('Digite sua senha').fill(usuario.senha);
  const resposta = esperarResposta(page, '/api/auth/login', 'POST');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  const rejeicao = await resposta;
  expect(rejeicao.status()).toBe(404);
  expect((await rejeicao.json()).erro).toBe('Usuário não encontrado ou inativo');
  await expect(page.getByTestId('error-message')).toHaveText('Usuário não encontrado ou inativo');
  await conferirSessaoEncerrada(page);
}
