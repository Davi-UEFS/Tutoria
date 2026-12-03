import type { APIRequestContext } from '@playwright/test';
import { test, expect } from '../support/fixtures.js';
import { API_URL } from '../support/ambiente.js';
import { fazerLogin } from '../support/autenticacao-caso1.js';
import { criarModelo, criarTurma, inscreverAluno } from '../support/cenarios-caso1.js';
import {
  abrirDesativacaoNoPerfil, abrirExclusaoTutor, conferirLoginInativo, conferirSessaoEncerrada,
  conferirSoftDelete, desativarPeloPerfil, excluirTutorPelaInterface,
} from '../support/desativacao.js';
import { autorizacao, buscarMeuPerfil, criarAdmin, criarAluno, criarTutor, type UsuarioTeste } from '../support/usuarios-caso1.js';

async function consultar(request: APIRequestContext, usuario: UsuarioTeste, caminho: string) {
  const resposta = await request.get(`${API_URL}${caminho}`, { headers: autorizacao(usuario) });
  expect(resposta.status(), 'Consulta dos vínculos acadêmicos').toBe(200);
  return resposta.json();
}

async function prepararVinculos(request: APIRequestContext, admin: UsuarioTeste, usuario: UsuarioTeste) {
  const tutor = usuario.tipo === 'TUTOR' ? usuario : await criarTutor(request);
  const aluno = usuario.tipo === 'ALUNO' ? usuario : await criarAluno(request);
  const turma = await criarTurma(request, tutor, await criarModelo(request, admin));
  await inscreverAluno(request, aluno, turma.codigoConvite);
  const observador = usuario.tipo === 'TUTOR' ? aluno : tutor;
  const caminho = usuario.tipo === 'TUTOR' ? '/api/me/turmas' : `/api/turmas/${turma.id}/alunos`;
  const antes = await consultar(request, observador, caminho);
  expect(antes.totalElements).toBe(1);
  const turmaAntes = await consultar(request, admin, `/api/turmas/${turma.id}`);
  return async () => {
    expect(await consultar(request, observador, caminho), 'A inscrição deve ser preservada').toEqual(antes);
    expect(await consultar(request, admin, `/api/turmas/${turma.id}`), 'A turma e seu tutor devem ser preservados').toEqual(turmaAntes);
  };
}

for (const perfil of ['tutor', 'aluno'] as const) {
  test.describe(`Desativação da conta pelo ${perfil}`, () => {
    test.use({ perfil });

    /*
    Abre o diálogo no Perfil e cancela. Não deve haver DELETE, alteração dos dados
    persistidos nem perda da sessão; recarregar o Perfil mantém a conta acessível.
    */
    test('cancelar mantém a conta ativa e autenticada', async ({ paginaAutenticada: page, usuario, request }) => {
      const antes = await buscarMeuPerfil(request, usuario);
      const exclusoes: string[] = [];
      page.on('request', req => { if (req.method() === 'DELETE') exclusoes.push(req.url()); });
      await abrirDesativacaoNoPerfil(page);
      await page.getByRole('dialog').getByRole('button', { name: 'Cancelar', exact: true }).click();
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('button', { name: 'Desativar minha conta', exact: true })).toBeVisible();
      expect(await buscarMeuPerfil(request, usuario)).toEqual(antes);
      expect(exclusoes).toEqual([]);
    });

    /*
    Desativa a conta pela interface, com vínculo em uma turma própria do cenário.
    Confere soft delete, preservação da turma/inscrição, encerramento da sessão,
    rejeição do token antigo e do login com as credenciais corretas (A02).
    Não existe variante de admin inativo: esse perfil é gerido diretamente no banco.
    */
    test('confirma soft delete, preserva vínculos e bloqueia novo acesso', async ({ paginaAutenticada: page, usuario, request }) => {
      const admin = await criarAdmin(request);
      const conferirVinculos = await prepararVinculos(request, admin, usuario);
      await desativarPeloPerfil(page, usuario.nome);
      await conferirSoftDelete(request, admin, usuario);
      await conferirVinculos();
      await page.goto('/perfil', { waitUntil: 'domcontentloaded' });
      await conferirSessaoEncerrada(page);
      await conferirLoginInativo(page, usuario);
    });
  });
}

test.describe('Exclusão de tutor pelo administrador', () => {
  test.use({ perfil: 'admin' });

  /* Cancelar a confirmação não envia DELETE e preserva tutor, acesso e listagem. */
  test('cancelar mantém o tutor ativo e listado', async ({ paginaAutenticada: page, request }) => {
    const tutor = await criarTutor(request);
    const antes = await buscarMeuPerfil(request, tutor);
    const exclusoes: string[] = [];
    page.on('request', req => { if (req.method() === 'DELETE') exclusoes.push(req.url()); });
    await abrirExclusaoTutor(page, tutor);
    await page.getByRole('dialog').getByRole('button', { name: 'Cancelar', exact: true }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByRole('button', { name: `Excluir ${tutor.nome}`, exact: true })).toBeVisible();
    expect(await buscarMeuPerfil(request, tutor)).toEqual(antes);
    expect(exclusoes).toEqual([]);
  });

  /*
  Exclui um tutor pela listagem administrativa. Os efeitos são os mesmos da
  desativação no Perfil, incluindo perda do acesso em uma sessão já aberta.
  O administrador permanece autenticado e o registro/vínculo do tutor é preservado.
  */
  test('excluir tem os mesmos efeitos da desativação pelo tutor', async ({ paginaAutenticada: adminPage, usuario: admin, page, request }) => {
    test.setTimeout(45_000);
    const tutor = await criarTutor(request);
    const conferirVinculos = await prepararVinculos(request, admin, tutor);
    await fazerLogin(page, tutor);
    await excluirTutorPelaInterface(adminPage, tutor);
    await conferirSoftDelete(request, admin, tutor);
    await conferirVinculos();
    expect(await buscarMeuPerfil(request, admin)).toMatchObject({ id: admin.id, ativo: true });
    await page.goto('/perfil', { waitUntil: 'domcontentloaded' });
    await conferirSessaoEncerrada(page);
    await conferirLoginInativo(page, tutor);
  });
});
