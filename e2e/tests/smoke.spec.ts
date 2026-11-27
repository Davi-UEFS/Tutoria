import { expect, test } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';

test('smoke: tutor faz login e carrega suas turmas usando a API e2e', async ({ page, request }) => {
  // O helper cria um usuário exclusivo, sem enviar email nem acessar o R2.
  const criacao = await request.post(`${API_URL}/api/test-support/tutor`);
  await expect(criacao).toBeOK();
  const usuario = await criacao.json();
  // O helper atual inverte email/matricula no DTO; o perfil fornece o email persistido.
  const perfil = await request.get(`${API_URL}/api/usuarios/me`, {
    headers: { Authorization: `Bearer ${usuario.token}` },
  });
  await expect(perfil).toBeOK();
  const { email, nome } = await perfil.json();

  await page.goto('/login');
  await page.getByPlaceholder('nome@exemplo.com').fill(email);
  await page.getByPlaceholder('Digite sua senha').fill(usuario.senha);

  const turmas = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.origin === API_URL && url.pathname === '/api/turmas/minhas-turmas'
      && response.request().method() === 'GET';
  });
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  await expect(page).toHaveURL('/professor/turmas');
  expect((await turmas).status()).toBe(200);
  await expect(page.getByRole('heading', { name: `Boas-vindas, ${nome}!` })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Criar nova sala', exact: true })).toBeVisible();
});
