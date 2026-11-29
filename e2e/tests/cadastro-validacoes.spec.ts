import { randomInt, randomUUID } from 'node:crypto';
import { test as base, expect, type Page } from '@playwright/test';
import { test } from '../support/fixtures.js';
import { criarFotoLocal } from '../support/cenarios-caso1.js';
import { vigiarEnviosInvalidos } from '../support/interface.js';

async function preencherAluno(page: Page, foto = true, termos = true) {
  await page.goto('/cadastro', { waitUntil: 'domcontentloaded' });
  if (foto) await page.locator('input[type="file"]').setInputFiles(criarFotoLocal());
  await page.locator('input[name="nome"]').fill(`Aluno E2E ${randomUUID()}`);
  await page.locator('input[name="matricula"]').fill(String(randomInt(10_000_000, 100_000_000)));
  await page.locator('input[name="email"]').fill(`cadastro-${randomUUID()}@example.invalid`);
  await page.locator('input[name="senha"]').fill('SenhaSomenteTeste42');
  await page.locator('input[name="confirmarSenha"]').fill('SenhaSomenteTeste42');
  if (termos) await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
}

/*
ESTE BLOCO TESTA A US06.
Para cada campo obrigatório do cadastro de aluno, preenche o formulário e apaga só ele.
Espera bloqueio pela validação nativa do navegador, permanência no cadastro
e nenhum envio à API.
*/
for (const campo of ['nome', 'matricula', 'email', 'senha', 'confirmarSenha']) {
  base(`A06: cadastro de aluno exige ${campo}`, async ({ page }) => {
    const envios = await vigiarEnviosInvalidos(page, '/api/usuarios/alunos');
    await preencherAluno(page);
    const entrada = page.locator(`input[name="${campo}"]`);
    await entrada.fill('');
    await page.getByRole('button', { name: 'Concluir o meu cadastro', exact: true }).click();
    expect(await entrada.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(true);
    expect(envios()).toBe(0);
    await expect(page).toHaveURL('/cadastro');
  });
}

/*
ESTE TESTE TESTA A US06.
Preenche o cadastro de aluno com senha e confirmação diferentes.
Espera uma mensagem de senhas divergentes e nenhum envio à API.
*/
base('A06: cadastro de aluno bloqueia senhas divergentes', async ({ page }) => {
  const envios = await vigiarEnviosInvalidos(page, '/api/usuarios/alunos');
  await preencherAluno(page);
  await page.locator('input[name="confirmarSenha"]').fill('OutraSenhaSomenteTeste42');
  await page.getByRole('button', { name: 'Concluir o meu cadastro', exact: true }).click();
  await expect(page.getByText('As senhas não coincidem!', { exact: true })).toBeVisible();
  expect(envios()).toBe(0);
});

/*
ESTE TESTE TESTA A US06.
Preenche o cadastro de aluno e aceita os termos, mas não seleciona uma foto.
Espera uma mensagem de foto obrigatória e nenhum envio à API.
*/
base('A06: cadastro de aluno exige foto', async ({ page }) => {
  const envios = await vigiarEnviosInvalidos(page, '/api/usuarios/alunos');
  await preencherAluno(page, false);
  await page.getByRole('button', { name: 'Concluir o meu cadastro', exact: true }).click();
  await expect(page.getByText('A fotografia de perfil é obrigatória para o carômetro.', { exact: true })).toBeVisible();
  expect(envios()).toBe(0);
});

/*
ESTE TESTE TESTA A US06.
Preenche o cadastro de aluno com uma foto local, mas não aceita os termos.
Espera uma mensagem exigindo o aceite e nenhum envio à API.
*/
base('A06: cadastro de aluno exige aceite dos termos', async ({ page }) => {
  const envios = await vigiarEnviosInvalidos(page, '/api/usuarios/alunos');
  await preencherAluno(page, true, false);
  await page.getByRole('button', { name: 'Concluir o meu cadastro', exact: true }).click();
  await expect(page.getByText('Você precisa aceitar os Termos de Uso para concluir o cadastro.', { exact: true })).toBeVisible();
  expect(envios()).toBe(0);
});

/*
ESTE BLOCO TESTA A US10.
Como administrador, tenta cadastrar um tutor deixando matrícula, nome ou e-mail vazio,
um campo por cenário. Espera a mensagem correspondente e nenhum envio à API.
*/
for (const [campo, erro] of [
  ['matricula', 'A matrícula é obrigatória.'],
  ['nome', 'O nome é obrigatório.'],
  ['email', 'O e-mail é obrigatório.'],
]) {
  test(`A06: administrador não cadastra tutor sem ${campo}`, async ({ paginaAutenticada: page }) => {
    const envios = await vigiarEnviosInvalidos(page, '/api/usuarios/tutores');
    await page.goto('/admin/tutores/novo', { waitUntil: 'domcontentloaded' });
    await page.locator('input[name="matricula"]').fill(String(randomInt(10_000_000, 100_000_000)));
    await page.locator('input[name="nome"]').fill(`Tutor E2E ${randomUUID()}`);
    await page.locator('input[name="email"]').fill(`tutor-${randomUUID()}@example.invalid`);
    await page.locator(`input[name="${campo}"]`).fill('');
    await page.getByRole('button', { name: 'Salvar e continuar', exact: true }).click();
    await expect(page.getByText(erro, { exact: true })).toBeVisible();
    expect(envios()).toBe(0);
  });
}

/*
ESTE TESTE TESTA A US10.
Como administrador, preenche o cadastro de tutor com um e-mail sem formato válido.
Espera bloqueio pela validação nativa do navegador e nenhum envio à API.
*/
test('A06: administrador não cadastra tutor com e-mail inválido', async ({ paginaAutenticada: page }) => {
  const envios = await vigiarEnviosInvalidos(page, '/api/usuarios/tutores');
  await page.goto('/admin/tutores/novo', { waitUntil: 'domcontentloaded' });
  await page.locator('input[name="matricula"]').fill(String(randomInt(10_000_000, 100_000_000)));
  await page.locator('input[name="nome"]').fill(`Tutor E2E ${randomUUID()}`);
  const email = page.locator('input[name="email"]');
  await email.fill('email-invalido');
  await page.getByRole('button', { name: 'Salvar e continuar', exact: true }).click();
  expect(await email.evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
  expect(envios()).toBe(0);
});
