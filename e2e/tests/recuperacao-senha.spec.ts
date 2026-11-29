import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import { criarUsuario, type UsuarioTeste } from '../support/usuarios-caso1.js';
import { autenticarPorApi, fazerLogin } from '../support/autenticacao-caso1.js';
import { aguardarEmail, extrairCodigo } from '../support/email.js';
import { esperarResposta } from '../support/interface.js';

const novaSenha = 'SenhaRedefinidaE2E42';
const erroCodigo = 'Código inválido ou expirado.';

async function solicitar(page: Page, request: APIRequestContext, usuario: UsuarioTeste) {
  await page.goto('/recuperar-senha', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('nome@exemplo.com').fill(usuario.email);
  const resposta = esperarResposta(page, '/api/recuperacao-senha', 'POST');
  await page.getByRole('button', { name: 'Solicitar redefinição', exact: true }).click();
  expect((await resposta).status()).toBe(200);
  await expect(page).toHaveURL('/redefinir-senha');
  const mensagem = await aguardarEmail(request, usuario.email, 'Tutoria | Recuperação de senha');
  return { ...mensagem, codigo: extrairCodigo(mensagem.html) };
}

async function redefinir(page: Page, codigo: string) {
  await page.getByPlaceholder('512207', { exact: true }).fill(codigo);
  await page.getByPlaceholder('Digite sua nova senha', { exact: true }).fill(novaSenha);
  const resposta = esperarResposta(page, '/api/recuperacao-senha/redefinir', 'POST');
  await page.getByRole('button', { name: 'Redefinir', exact: true }).click();
  return resposta;
}

function codigoIncorreto(codigo: string) {
  return codigo === '999999' ? '100000' : String(Number(codigo) + 1);
}

for (const perfil of ['tutor', 'aluno'] as const) {
  test.describe(`A08: recuperação de senha de ${perfil}`, () => {
    /*
    ESTE BLOCO TESTA A US06.
    Solicita recuperação, lê o código no e-mail capturado e redefine pela interface.
    Espera login com a senha nova, rejeição da antiga e impossibilidade de reutilizar o código.
    */
    test('redefine a senha usando o código recebido por e-mail', async ({ page, request }) => {
      test.setTimeout(45_000);
      const usuario = await criarUsuario(request, perfil);
      const mensagem = await solicitar(page, request, usuario);
      expect((await redefinir(page, mensagem.codigo)).status()).toBe(200);
      await expect(page).toHaveURL('/login');
      expect(await page.evaluate(() => sessionStorage.getItem('recuperacaoEmail') === null)).toBe(true);
      await fazerLogin(page, { ...usuario, senha: novaSenha });
      const antiga = await request.post(`${API_URL}/api/auth/login`, { data: { email: usuario.email, senha: usuario.senha } });
      expect(antiga.status()).toBe(401);
      const repetida = await request.post(`${API_URL}/api/recuperacao-senha/redefinir`, {
        data: { email: usuario.email, codigo: Number(mensagem.codigo), novaSenha: 'OutraSenhaE2E42' },
      });
      expect(repetida.status()).toBe(400);
    });

    /*
    ESTE BLOCO TESTA A US06.
    Envia um código diferente do recebido. Espera erro sem alterar a senha atual.
    Em seguida, o código correto ainda deve permitir a redefinição.
    */
    test('rejeita código incorreto e permite corrigir a tentativa', async ({ page, request }) => {
      const usuario = await criarUsuario(request, perfil);
      const mensagem = await solicitar(page, request, usuario);
      expect((await redefinir(page, codigoIncorreto(mensagem.codigo))).status()).toBe(400);
      await expect(page.getByRole('alert')).toHaveText(erroCodigo);
      await autenticarPorApi(request, usuario);
      expect((await redefinir(page, mensagem.codigo)).status()).toBe(200);
      await expect(page).toHaveURL('/login');
    });

    /*
    ESTE BLOCO TESTA A US06.
    Expira a recuperação exclusiva pelo test-support, sem esperar cinco minutos.
    O código recebido deve ser rejeitado na interface, preservando a senha anterior.
    */
    test('rejeita o código recebido após sua expiração', async ({ page, request }) => {
      const usuario = await criarUsuario(request, perfil);
      const mensagem = await solicitar(page, request, usuario);
      const expiracao = await request.post(`${API_URL}/api/test-support/recuperacao/${usuario.id}/expirar`);
      expect(expiracao.status()).toBe(204);
      expect((await redefinir(page, mensagem.codigo)).status()).toBe(400);
      await expect(page.getByRole('alert')).toHaveText(erroCodigo);
      await autenticarPorApi(request, usuario);
    });

    /*
    ESTE BLOCO TESTA A US06.
    Envia cinco códigos incorretos e depois tenta o código correto recebido por e-mail.
    Espera rejeição por limite de tentativas e preservação da senha anterior.
    */
    test('bloqueia o código após cinco tentativas incorretas', async ({ page, request }) => {
      test.setTimeout(45_000);
      const usuario = await criarUsuario(request, perfil);
      const mensagem = await solicitar(page, request, usuario);
      for (let tentativa = 0; tentativa < 5; tentativa++) {
        expect((await redefinir(page, codigoIncorreto(mensagem.codigo))).status()).toBe(400);
        await expect(page.getByRole('alert')).toHaveText(erroCodigo);
      }
      expect((await redefinir(page, mensagem.codigo)).status()).toBe(400);
      await expect(page.getByRole('alert')).toHaveText(erroCodigo);
      await autenticarPorApi(request, usuario);
    });

    /*
    ESTE BLOCO TESTA A US06.
    Reenvia o código pela interface e lê o novo e-mail exclusivo do cenário.
    O código do novo e-mail deve permitir redefinir a senha e entrar novamente.
    */
    test('reenvia o e-mail e aceita o código mais recente', async ({ page, request }) => {
      test.setTimeout(45_000);
      const usuario = await criarUsuario(request, perfil);
      const anterior = await solicitar(page, request, usuario);
      const resposta = esperarResposta(page, '/api/recuperacao-senha', 'POST');
      await page.getByRole('button', { name: 'Reenviar código', exact: true }).click();
      expect((await resposta).status()).toBe(200);
      await expect(page.getByRole('alert')).toHaveText('Novo código enviado!');
      const mensagem = await aguardarEmail(request, usuario.email, 'Tutoria | Recuperação de senha', anterior.id);
      expect((await redefinir(page, extrairCodigo(mensagem.html))).status()).toBe(200);
      await expect(page).toHaveURL('/login');
      await fazerLogin(page, { ...usuario, senha: novaSenha });
    });
  });
}
