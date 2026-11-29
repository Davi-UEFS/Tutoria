import { randomUUID } from 'node:crypto';
import { test, expect } from '../support/fixtures.js';
import { criarUsuario, buscarMeuPerfil } from '../support/usuarios-caso1.js';
import { autenticarPorApi, fazerLogin } from '../support/autenticacao-caso1.js';
import { esperarResposta } from '../support/interface.js';

for (const perfil of ['tutor', 'aluno'] as const) {
  test.describe(`A04: perfil de ${perfil} sem foto`, () => {
    test.use({ perfil });
    /*
    ESTE BLOCO TESTA A US06 PARA TUTOR E ALUNO.
    Altera nome e e-mail pela interface, sem enviar foto, e entra novamente
    com o novo e-mail em uma sessão separada.
    Espera que os dados atualizados apareçam no perfil e persistam na API.
    */
    test('nome e e-mail persistem após novo login', async ({ paginaAutenticada: editar, usuario, page, request }) => {
      await editar.goto('/perfil', { waitUntil: 'domcontentloaded' });
      await editar.getByRole('button', { name: /Editar/ }).click();
      await expect(editar).toHaveURL('/editar');
      const email = editar.getByPlaceholder('nome@uefs.br', { exact: true });
      await expect(email).toHaveValue(usuario.email);
      const novo = { ...usuario, nome: `Perfil atualizado ${randomUUID()}`, email: `perfil-${randomUUID()}@example.invalid` };
      await editar.getByPlaceholder('Ex: Rafael Silva Santos').fill(novo.nome);
      await email.fill(novo.email);
      const resposta = esperarResposta(editar, '/api/usuarios/me', 'PUT');
      await editar.getByRole('button', { name: 'Salvar', exact: true }).click();
      const atualizacao = await resposta;
      expect(atualizacao.status()).toBe(200);
      expect(await atualizacao.json()).toMatchObject({ nome: novo.nome, email: novo.email, fotoPerfilUrl: null });
      await fazerLogin(page, novo);
      await page.goto('/perfil', { waitUntil: 'domcontentloaded' });
      await expect(page.getByText(novo.email, { exact: true }).first()).toBeVisible();
      const sessao = await autenticarPorApi(request, novo);
      expect(await buscarMeuPerfil(request, sessao)).toMatchObject({ nome: novo.nome, email: novo.email, fotoPerfilUrl: null });
    });

    /*
    ESTE BLOCO TESTA A US06 PARA TUTOR E ALUNO.
    Tenta trocar o e-mail pelo de outra conta existente.
    Espera HTTP 409 e erro na interface; o nome e o e-mail originais devem permanecer
    na API e voltar a aparecer no formulário após recarregar a página.
    */
    test('rejeita e-mail duplicado e preserva os dados', async ({ paginaAutenticada: page, usuario, request }) => {
      const outro = await criarUsuario(request, perfil);
      await page.goto('/editar', { waitUntil: 'domcontentloaded' });
      const email = page.getByPlaceholder('nome@uefs.br', { exact: true });
      await expect(email).toHaveValue(usuario.email);
      await email.fill(outro.email);
      const resposta = esperarResposta(page, '/api/usuarios/me', 'PUT');
      await page.getByRole('button', { name: 'Salvar', exact: true }).click();
      const rejeicao = await resposta;
      expect(rejeicao.status()).toBe(409);
      expect((await rejeicao.json()).erro).toBe('O e-mail informado já está em uso por outra conta');
      await expect(page.getByText('Erro ao atualizar os dados.', { exact: true })).toBeVisible();
      expect(await buscarMeuPerfil(request, usuario)).toMatchObject({ nome: usuario.nome, email: usuario.email, fotoPerfilUrl: null });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByPlaceholder('nome@uefs.br', { exact: true })).toHaveValue(usuario.email);
    });
  });
}
