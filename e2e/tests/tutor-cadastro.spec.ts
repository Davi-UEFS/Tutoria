import { randomInt, randomUUID } from 'node:crypto';
import { test, expect } from '../support/fixtures.js';
import { fazerLogin } from '../support/autenticacao-caso1.js';
import { aguardarEmail, extrairSenhaTemporaria } from '../support/email.js';
import { esperarResposta } from '../support/interface.js';

/*
ESTE TESTE TESTA A US10.
O administrador cadastra um tutor pela interface e obtém a senha no e-mail capturado.
Espera cadastro persistido e login real do novo tutor com as credenciais recebidas.
*/
test('A07: administrador cadastra tutor e ele entra com a senha recebida por e-mail', async ({ paginaAutenticada: admin, page, request }) => {
  test.setTimeout(45_000);
  const nome = `Tutor cadastrado ${randomUUID()}`;
  const email = `tutor-${randomUUID()}@example.invalid`;
  await admin.goto('/admin/tutores/novo', { waitUntil: 'domcontentloaded' });
  await admin.locator('input[name="matricula"]').fill(String(randomInt(10_000_000, 100_000_000)));
  await admin.locator('input[name="nome"]').fill(nome);
  await admin.locator('input[name="email"]').fill(email);
  const resposta = esperarResposta(admin, '/api/usuarios/tutores', 'POST');
  await admin.getByRole('button', { name: 'Salvar e continuar', exact: true }).click();
  expect((await resposta).status()).toBe(201);
  await expect(admin).toHaveURL('/admin/tutores');
  const mensagem = await aguardarEmail(request, email, 'Tutoria | Suas credenciais de acesso');
  const senha = extrairSenhaTemporaria(mensagem.html);
  await fazerLogin(page, { email, senha, tipo: 'TUTOR' });
  await expect(page.getByRole('heading', { name: `Boas-vindas, ${nome}!`, exact: true })).toBeVisible();
});
