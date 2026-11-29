import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { criarUsuario } from '../support/usuarios-caso1.js';
import { esperarResposta } from '../support/interface.js';

/*
ESTE BLOCO TESTA A US06.
Para cada perfil, cria uma conta ativa e tenta entrar com uma senha incorreta.
Espera HTTP 401, mensagem de credenciais inválidas e permanência no login,
sem salvar token ou usuário na sessão do navegador.
*/
for (const perfil of ['tutor', 'aluno', 'admin'] as const) {
  test(`A02: ${perfil} não entra com senha incorreta`, async ({ page, request }) => {
    const usuario = await criarUsuario(request, perfil);
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.getByPlaceholder('nome@exemplo.com').fill(usuario.email);
    await page.getByPlaceholder('Digite sua senha').fill('SenhaIncorretaE2E');
    const resposta = esperarResposta(page, '/api/auth/login', 'POST');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    expect((await resposta).status()).toBe(401);
    await expect(page.getByTestId('error-message')).toHaveText('Email ou senha inválidos');
    await expect(page).toHaveURL('/login');
    expect(await page.evaluate(() => [localStorage.getItem('@token'), localStorage.getItem('@user')])).toEqual([null, null]);
  });
}

/*
ESTE TESTE TESTA A US06.
Tenta entrar com um e-mail exclusivo que não foi cadastrado.
Espera HTTP 404, mensagem de usuário não encontrado e permanência no login,
sem criar uma sessão no navegador.
*/
test('A02: conta inexistente não cria sessão', async ({ page }) => {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('nome@exemplo.com').fill(`inexistente-${randomUUID()}@example.invalid`);
  await page.getByPlaceholder('Digite sua senha').fill('SenhaApenasTeste42');
  const resposta = esperarResposta(page, '/api/auth/login', 'POST');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  expect((await resposta).status()).toBe(404);
  await expect(page.getByTestId('error-message')).toHaveText('Usuário não encontrado ou inativo');
  await expect(page).toHaveURL('/login');
  expect(await page.evaluate(() => [localStorage.getItem('@token'), localStorage.getItem('@user')])).toEqual([null, null]);
});
