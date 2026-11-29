import { expect, type Page, type APIRequestContext } from '@playwright/test';
import type { UsuarioTeste } from './usuarios.js';
import { API_URL } from './ambiente.js';

export async function realizarLogin(
    page: Page,
    usuario: UsuarioTeste
): Promise<void> {

  await page.goto('/login');

  await page
      .getByPlaceholder('nome@exemplo.com')
      .fill(usuario.email);

  await page
      .getByPlaceholder('Digite sua senha')
      .fill(usuario.senha);

  await page
      .getByRole('button', { name: 'Entrar', exact: true })
      .click();

  await expect(page).not.toHaveURL(/\/login\/?$/);

  // Fecha o tutorial do Tutoré quando apresentado.
  const fecharTutorial = page.getByRole('button', {
    name: 'Fechar tutorial',
    exact: true,
  });

  const tutorialAberto = await fecharTutorial
      .waitFor({ state: 'visible', timeout: 3000 })
      .then(() => true)
      .catch(() => false);

  if (tutorialAberto) {
    await fecharTutorial.click();
    await expect(fecharTutorial).toBeHidden();
  }
}

export async function autenticarAdmin(
    request: APIRequestContext
): Promise<string> {
  const resposta = await request.post(
      `${API_URL}/api/auth/login`,
      {
        data: {
          email: 'admin@uefs.br',
          senha: '12345678',
        },
      }
  );

  await expect(resposta).toBeOK();

  const dados = await resposta.json();

  expect(dados.token).toBeTruthy();

  return dados.token;
}