import { randomInt, randomUUID } from 'node:crypto';
import { test, expect } from '../support/fixtures.js';
import { fazerLogin } from '../support/autenticacao-caso1.js';
import { criarFotoLocal } from '../support/cenarios-caso1.js';
import { aguardarEmail, extrairCodigo } from '../support/email.js';
import { esperarResposta } from '../support/interface.js';
import { conferirFoto, conferirImagemNaTela, prepararR2, statusFoto } from '../support/r2.js';

// URLs assinadas não devem ser gravadas em traces de falhas.
test.use({ trace: 'off' });
test.beforeAll(async () => prepararR2());

/*
ESTE TESTE TESTA A US06.
Cadastra um aluno pela interface com foto no R2 real e depois entra na conta.
Espera persistência dos bytes enviados no bucket e carregamento da foto no perfil.
*/
test('A09: cadastro completo de aluno envia foto ao R2 real', async ({ page, request }) => {
  test.setTimeout(60_000);
  const email = `aluno-r2-${randomUUID()}@example.invalid`;
  const senha = 'SenhaAlunoR2Teste42';
  const foto = criarFotoLocal();
  await page.goto('/cadastro', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type="file"]').setInputFiles(foto);
  await page.locator('input[name="nome"]').fill(`Aluno R2 ${randomUUID()}`);
  await page.locator('input[name="matricula"]').fill(String(randomInt(10_000_000, 100_000_000)));
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="senha"]').fill(senha);
  await page.locator('input[name="confirmarSenha"]').fill(senha);
  await page.getByRole('checkbox', { name: /Li e aceito/ }).check();
  const resposta = esperarResposta(page, '/api/usuarios/alunos', 'POST');
  await page.getByRole('button', { name: 'Concluir o meu cadastro', exact: true }).click();
  const cadastro = await resposta;
  expect(cadastro.status()).toBe(201);
  const { fotoPerfilUrl } = await cadastro.json();
  await conferirFoto(request, fotoPerfilUrl, foto.buffer);
  const emailConfirmacao = await aguardarEmail(
    request,
    email,
    'Tutoria | Confirmação de e-mail',
  );
  await page.getByPlaceholder('123456').fill(extrairCodigo(emailConfirmacao.html));
  const confirmacao = esperarResposta(page, '/api/usuarios/alunos/confirmar-email', 'POST');
  await page.getByRole('button', { name: 'Confirmar e-mail', exact: true }).click();
  expect((await confirmacao).status()).toBe(204);
  await page.getByRole('dialog').getByRole('button', { name: 'OK', exact: true }).click();
  await expect(page).toHaveURL('/login');
  await fazerLogin(page, { email, senha, tipo: 'ALUNO' });
  await page.goto('/perfil', { waitUntil: 'domcontentloaded' });
  await conferirImagemNaTela(page);
});

for (const perfil of ['tutor', 'aluno'] as const) {
  test.describe(`A09: foto de ${perfil} no R2 real`, () => {
    test.use({ perfil });
    /*
    ESTE BLOCO TESTA A US06.
    Envia uma foto e depois a substitui pela interface de edição de perfil.
    Espera a foto nova persistida e exibida, e o objeto anterior removido do R2.
    */
    test('envia e substitui a foto preservando o perfil após recarregar', async ({ paginaAutenticada: page, request }) => {
      test.setTimeout(60_000);
      let anterior: string | undefined;
      for (const nome of ['antes.png', 'depois.png']) {
        const foto = { ...criarFotoLocal(), name: nome };
        await page.goto('/editar', { waitUntil: 'domcontentloaded' });
        await page.locator('input[type="file"]').setInputFiles(foto);
        const resposta = esperarResposta(page, '/api/usuarios/me', 'PUT');
        await page.getByRole('button', { name: 'Salvar', exact: true }).click();
        const atualizacao = await resposta;
        expect(atualizacao.status()).toBe(200);
        const { fotoPerfilUrl } = await atualizacao.json();
        await conferirFoto(request, fotoPerfilUrl, foto.buffer);
        if (anterior) {
          expect(new URL(fotoPerfilUrl).pathname).not.toBe(new URL(anterior).pathname);
          expect(await statusFoto(request, anterior), 'O objeto substituído foi removido').toBe(404);
        }
        anterior = fotoPerfilUrl;
        await expect(page).toHaveURL('/perfil');
        await conferirImagemNaTela(page);
      }
      await page.reload({ waitUntil: 'domcontentloaded' });
      await conferirImagemNaTela(page);
    });
  });
}
