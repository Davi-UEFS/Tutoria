import { randomUUID } from 'node:crypto';
import { test, expect } from '../support/fixtures.js';
import { API_URL } from '../support/ambiente.js';
import { criarAdmin, criarTutor, autorizacao } from '../support/usuarios-caso1.js';
import { criarDadosModelo, criarModelo, criarTurma, inscreverAluno } from '../support/cenarios-caso1.js';
import { esperarResposta } from '../support/interface.js';

const areas = {
  tutor: { pagina: '/professor/turmas', api: '/api/turmas/minhas-turmas' },
  aluno: { pagina: '/aluno/turmas', api: '/api/me/turmas' },
  admin: { pagina: '/admin/tutores', api: '/api/usuarios/tutores' },
};

/*
ESTE BLOCO TESTA AS US06 E US10 (RNF02).
Para cada perfil em areas, tenta abrir sua home page sem autenticação.
Espera redirecionamento ao login na interface e HTTP 401 na API correspondente.
*/
for (const [perfil, area] of Object.entries(areas)) {
  test(`A03: visitante não acessa a área de ${perfil}`, async ({ page, request }) => {
    await page.goto(area.pagina, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL('/login');
    expect((await request.get(`${API_URL}${area.api}`)).status()).toBe(401);
  });
}

/*
ESTE BLOCO TESTA AS US06 E US10 (RNF02).
Para cada perfil autenticado, tenta acessar as áreas dos outros dois perfis.
Espera a tela de acesso não autorizado e HTTP 403 nas APIs dessas áreas.
*/
for (const perfil of ['tutor', 'aluno', 'admin'] as const) {
  test.describe(`A03: limites do perfil ${perfil}`, () => {
    test.use({ perfil });
    for (const outro of ['tutor', 'aluno', 'admin'] as const) {
      if (outro === perfil) continue;
      test(`não acessa a área de ${outro}`, async ({ paginaAutenticada: page, request, usuario }) => {
        await page.goto(areas[outro].pagina, { waitUntil: 'domcontentloaded' });
        await expect(page.getByRole('heading', { name: 'Acesso Não Autorizado', exact: true })).toBeVisible();
        expect((await request.get(`${API_URL}${areas[outro].api}`, { headers: autorizacao(usuario) })).status()).toBe(403);
      });
    }
  });
}

for (const perfil of ['tutor', 'aluno'] as const) {
  test.describe(`A03: recursos de outra turma para ${perfil}`, () => {
    test.use({ perfil });
    /*
    ESTE BLOCO TESTA A US06 E O ISOLAMENTO ENTRE TURMAS (RNF02).
    Confirma o acesso à turma própria e tenta abrir uma turma de outro tutor,
    como tutor sem propriedade ou aluno sem inscrição nessa turma.
    Espera HTTP 403 e erro na interface, sem revelar nome ou código da turma alheia.
    */
    test('não lê dados de turma alheia', async ({ paginaAutenticada: page, request, usuario }) => {
      const admin = await criarAdmin(request);
      const dono = await criarTutor(request);
      const modelo = await criarModelo(request, admin);
      const alheia = await criarTurma(request, dono, modelo);
      const propria = await criarTurma(request, perfil === 'tutor' ? usuario : await criarTutor(request), modelo);
      if (perfil === 'aluno') await inscreverAluno(request, usuario, propria.codigoConvite);
      expect((await request.get(`${API_URL}/api/turmas/${propria.id}`, { headers: autorizacao(usuario) })).status()).toBe(200);
      // O aluno pode ser barrado na navegação antes de consultar os detalhes.
      // A autorização da API é conferida diretamente em ambos os perfis.
      const negada = await request.get(`${API_URL}/api/turmas/${alheia.id}`, {
        headers: autorizacao(usuario),
      });
      expect(negada.status()).toBe(403);
      const corpo = await negada.text();
      expect(corpo).not.toContain(alheia.nome);
      expect(corpo).not.toContain(alheia.codigoConvite);
      await page.goto(`${perfil === 'tutor' ? '' : '/aluno'}/turmas/${alheia.id}`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText('Turma não encontrada.', { exact: true }).first()).toBeVisible();
      await expect(page.locator('main')).not.toContainText(alheia.nome);
    });
  });

  test.describe(`A03: operações administrativas por ${perfil}`, () => {
    test.use({ perfil });
    /*
    ESTE BLOCO TESTA A US10 (RNF02).
    Como tutor ou aluno, tenta abrir o cadastro de tutor e enviá-lo pela API.
    Espera acesso não autorizado na interface, HTTP 403 e nenhum tutor criado.
    */
    test('não cadastra tutor por URL ou API', async ({ paginaAutenticada: page, request, usuario }) => {
      await page.goto('/admin/tutores/novo', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: 'Acesso Não Autorizado', exact: true })).toBeVisible();
      const email = `negado-${randomUUID()}@example.invalid`;
      const nome = `Tutor não autorizado ${randomUUID()}`;
      const resposta = await request.post(`${API_URL}/api/usuarios/tutores`, {
        headers: autorizacao(usuario), data: { nome, matricula: String(Math.floor(Math.random() * 90_000_000) + 10_000_000), email },
      });
      expect(resposta.status()).toBe(403);
      const admin = await criarAdmin(request);
      const consulta = await request.get(`${API_URL}/api/usuarios`, { headers: autorizacao(admin), params: { nome } });
      expect(consulta.status()).toBe(200);
      expect((await consulta.json()).totalElements).toBe(0);
    });

    /*
    ESTE BLOCO TESTA A US11 (RNF02).
    Como tutor ou aluno, tenta abrir o cadastro de modelo e criar, alterar ou excluir
    modelos pela API. Espera acesso negado na interface e HTTP 403 nessas operações.
    Confere que nenhum modelo foi criado e que o modelo existente foi preservado.
    */
    test('não cadastra nem modifica modelo administrativo por URL ou API', async ({ paginaAutenticada: page, request, usuario }) => {
      await page.goto('/admin/modelos/novo', { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: 'Acesso Não Autorizado', exact: true })).toBeVisible();
      const dados = criarDadosModelo();
      expect((await request.post(`${API_URL}/api/modelos`, { headers: autorizacao(usuario), data: dados })).status()).toBe(403);
      const admin = await criarAdmin(request);
      const modelo = await criarModelo(request, admin);
      expect((await request.put(`${API_URL}/api/modelos/${modelo.id}`, { headers: autorizacao(usuario), data: dados })).status()).toBe(403);
      expect((await request.delete(`${API_URL}/api/modelos/${modelo.id}`, { headers: autorizacao(usuario) })).status()).toBe(403);
      const consulta = await request.get(`${API_URL}/api/modelos`, { headers: autorizacao(admin), params: { termo: dados.codigoDisciplina } });
      expect(consulta.status()).toBe(200);
      expect((await consulta.json()).totalElements).toBe(0);
      const preservado = await request.get(`${API_URL}/api/modelos/${modelo.id}`, { headers: autorizacao(admin) });
      expect(preservado.status()).toBe(200);
      expect(await preservado.json()).toEqual(modelo);
    });
  });
}

/*
ESTE BLOCO TESTA A US06 E A RESTRIÇÃO DE EDIÇÃO POR PROPRIEDADE (RNF02).
Um tutor tenta abrir a edição e enviar um PUT válido para a turma de outro tutor.
Espera erro na interface e HTTP 403. A consulta pelo proprietário deve confirmar
que todos os dados da turma continuam iguais aos anteriores à tentativa.
*/
test.describe('A03: edição de turma alheia', () => {
  test.use({ perfil: 'tutor' });
  test('URL e PUT não permitem alterar a turma de outro tutor', async ({ paginaAutenticada: page, request, usuario }) => {
    const admin = await criarAdmin(request);
    const dono = await criarTutor(request);
    const modelo = await criarModelo(request, admin);
    const turma = await criarTurma(request, dono, modelo);
    const url = `${API_URL}/api/turmas/${turma.id}`;
    const anterior = await request.get(url, { headers: autorizacao(dono) });
    expect(anterior.status()).toBe(200);
    const dados = await anterior.json();
    const resposta = esperarResposta(page, `/api/turmas/${turma.id}`, 'GET');
    await page.goto(`/turmas/${turma.id}/editar`, { waitUntil: 'domcontentloaded' });
    expect((await resposta).status()).toBe(403);
    await expect(page.getByRole('alert')).toContainText('Turma não encontrada.');
    const tentativa = await request.put(url, {
      headers: autorizacao(usuario),
      data: {
        nome: `Alteração negada ${randomUUID()}`, dataInicioPeriodo: dados.dataInicioPeriodo,
        dataFimPeriodo: dados.dataFimPeriodo, cargaHoraria: 60, pesoTutor: 50,
        pesoAutovaliacao: 25, pesoAvaliacaoPares: 25, bonusPapelMaximo: 1,
        autoavaliacao: true, avaliacaoPares: true, ativa: true, modeloId: modelo.id,
      },
    });
    expect(tentativa.status()).toBe(403);
    const preservada = await request.get(url, { headers: autorizacao(dono) });
    expect(preservada.status()).toBe(200);
    expect(await preservada.json()).toEqual(dados);
  });
});
