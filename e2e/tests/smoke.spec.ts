import { expect, test } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import { fazerLogin } from '../support/autenticacao-caso1.js';
import { criarModelo, criarTurma, inscreverAluno } from '../support/cenarios-caso1.js';
import { buscarMeuPerfil, criarAdmin, criarAluno, criarTutor } from '../support/usuarios-caso1.js';

/*
ESTE TESTE TESTA A US06 NO FLUXO INICIAL DO TUTOR.
Prepara os três perfis, modelo, turma e inscrição por API e entra como tutor pela interface.
Espera login bem-sucedido, carregamento real das turmas e exibição da turma preparada.
O preparo dos dados permite verificar a integração entre navegador, API e banco.
*/
test('smoke: tutor faz login e carrega suas turmas usando a API e2e', async ({ page, request }) => {
  const admin = await criarAdmin(request);
  const usuario = await criarTutor(request);
  const aluno = await criarAluno(request);
  const modelo = await criarModelo(request, admin);
  const turma = await criarTurma(request, usuario, modelo);
  const inscricao = await inscreverAluno(request, aluno, turma.codigoConvite);
  expect(inscricao.aluno_id).toBe(aluno.id);
  expect(inscricao.turma_id).toBe(turma.id);

  const perfil = await buscarMeuPerfil(request, usuario);
  expect(perfil.email).toBe(usuario.email);

  const turmas = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.origin === API_URL && url.pathname === '/api/turmas/minhas-turmas'
      && response.request().method() === 'GET';
  });
  await fazerLogin(page, usuario);

  await expect(page).toHaveURL('/professor/turmas');
  expect((await turmas).status()).toBe(200);
  await expect(page.getByRole('heading', { name: `Boas-vindas, ${perfil.nome}!` })).toBeVisible();
  await expect(page.getByText(turma.nome, { exact: true })).toBeVisible();
});
