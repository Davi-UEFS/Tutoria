import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { API_URL } from '../support/ambiente.js';
import {
  avaliarTodosDireto, concluirSessao, configurarComponentes, criarCenario, login, registrarChamada,
  type UsuarioTest,
} from '../support/cenarios.js';
import { lerEntradaXlsx } from '../support/xlsx.js';

const autenticado = (usuario: UsuarioTest) => ({ headers: { Authorization: `Bearer ${usuario.token}` } });

async function prepararTurma(request: APIRequestContext) {
  const cenario = await criarCenario(request, 1, 'DIRETA');
  await configurarComponentes(request, cenario, false, false, 'DIRETA');
  await registrarChamada(request, cenario);
  await avaliarTodosDireto(request, cenario, 8.25);
  await concluirSessao(request, cenario);
  const [aluno] = cenario.alunos;
  return {
    ...cenario, aluno,
    salaAluno: `/aluno/turmas/${cenario.turmaId}/sessoes`,
    salaTutor: `/turmas/${cenario.turmaId}/turma`,
    notaUrl: `${API_URL}/api/alunos/me/sessoes/${cenario.sessaoId}/notas`,
  };
}

type Turma = Awaited<ReturnType<typeof prepararTurma>>;

async function conferirHistorico(request: APIRequestContext, turma: Turma, ativa: boolean) {
  const resposta = await request.get(
    `${API_URL}/api/turmas/${turma.turmaId}/historico-desempenho`, autenticado(turma.tutor),
  );
  expect(resposta.status()).toBe(200);
  const { alunos } = await resposta.json();
  expect(alunos).toMatchObject([{
    alunoId: turma.aluno.id,
    inscricaoAtiva: ativa,
    notasDaTurma: { historico: [{ sessaoId: turma.sessaoId, notaFinal: 8.25 }] },
  }]);
  return alunos[0].matricula as string;
}

async function conferirMatriculaEmVermelho(request: APIRequestContext, turma: Turma, matricula: string) {
  const resposta = await request.get(`${API_URL}/api/relatorios/turmas/${turma.turmaId}/excel`, {
    ...autenticado(turma.tutor),
    params: { incluirPresenca: false, incluirDetalhes: false, incluirCargos: false },
  });
  expect(resposta.status()).toBe(200);
  const arquivo = await resposta.body();
  const planilha = lerEntradaXlsx(arquivo, 'xl/worksheets/sheet1.xml');
  const textos = [...lerEntradaXlsx(arquivo, 'xl/sharedStrings.xml').matchAll(/<si><t[^>]*>([^<]*)<\/t><\/si>/g)]
    .map(([, valor]) => valor);
  const celula = planilha.match(/<c r="A2"[^>]*\bs="(\d+)"[^>]*><v>(\d+)<\/v><\/c>/);
  expect(celula, 'A matrícula do aluno inativo deve constar na planilha com um estilo').not.toBeNull();
  expect(textos[Number(celula?.[2])]).toBe(matricula);

  const estilos = lerEntradaXlsx(arquivo, 'xl/styles.xml');
  const formatos = estilos.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] ?? '';
  const fontes = estilos.match(/<fonts\b[^>]*>([\s\S]*?)<\/fonts>/)?.[1] ?? '';
  const formato = formatos.match(/<xf\b[^>]*>/g)?.[Number(celula?.[1])];
  const indiceFonte = formato?.match(/\bfontId="(\d+)"/)?.[1];
  const fonte = fontes.match(/<font>[\s\S]*?<\/font>/g)?.[Number(indiceFonte)];
  // O índice 16 da paleta XLSX é o vermelho escuro.
  expect(fonte).toMatch(/<color\b[^>]*\bindexed="16"/);
  expect(planilha).toMatch(/<c r="E2"[^>]*><v>8\.25<\/v><\/c>/);
}

async function enviarConvite(page: Page, turma: Turma) {
  await page.goto(`/entrar/${turma.codigoConvite}`);
  const dialogo = page.getByRole('dialog');
  await expect(dialogo.getByPlaceholder('Ex: AFF36B')).toHaveValue(turma.codigoConvite);
  const [resposta] = await Promise.all([
    page.waitForResponse(response =>
      response.url() === `${API_URL}/api/turmas/inscricao` && response.request().method() === 'POST',
    ),
    dialogo.getByRole('button', { name: 'Entrar', exact: true }).click(),
  ]);
  return resposta.status();
}

test.describe('D06 - Saída, expulsão e reingresso', () => {
  test.setTimeout(90_000);

  for (const formatoAntigo of [false, true]) {
    test(`turma encerrada preserva o histórico e atualiza o aluno${formatoAntigo ? ' com formato antigo da API' : ''}`, async ({ page, request }) => {
      if (formatoAntigo) {
        await page.route('**/api/me/turmas?*', async route => {
          const resposta = await route.fetch();
          const dados = await resposta.json();
          dados.content = dados.content.map((inscricao: Record<string, unknown>) => {
            const anterior = { ...inscricao };
            delete anterior.turmaAtiva;
            delete anterior.dataRemocao;
            delete anterior.dataExpulsao;
            return anterior;
          });
          await route.fulfill({ response: resposta, json: dados });
        });
      }

      const turma = await prepararTurma(request);
      await login(page, turma.aluno);
      await page.getByRole('button', { name: 'Sair do tutorial', exact: true }).click();
      await expect(page.getByText('Ativa', { exact: true })).toBeVisible();

      const arquivamento = await request.delete(
        `${API_URL}/api/turmas/${turma.turmaId}`, autenticado(turma.tutor),
      );
      expect(arquivamento.status()).toBe(204);
      await expect(page.getByText('Encerrada', { exact: true })).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText('Expulso', { exact: true })).toHaveCount(0);

      const inscricoes = await request.get(`${API_URL}/api/me/turmas?ativa=false`, autenticado(turma.aluno));
      expect((await inscricoes.json()).content).toEqual(expect.arrayContaining([
        expect.objectContaining({ turma_id: turma.turmaId, ativa: true, turmaAtiva: false, dataExpulsao: null }),
      ]));

      await page.getByRole('button', { name: 'Ver sala', exact: true }).click();
      await expect(page.getByText('Esta turma foi encerrada pelo tutor. Os dados estão disponíveis apenas para consulta.', { exact: true })).toBeVisible();
      await page.goto(turma.salaAluno);
      await expect(page.getByText('Presente', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Fazer avaliações' })).toHaveCount(0);

      const nota = await request.get(turma.notaUrl, autenticado(turma.aluno));
      expect(nota.status()).toBe(200);
      expect(await nota.json()).toMatchObject({ notaFinal: 8.25 });

      await page.goto(`/aluno/turmas/${turma.turmaId}/sessoes/${turma.sessaoId}/avaliar`);
      await expect(page.getByRole('alert')).toHaveText('Esta turma foi encerrada pelo tutor. Não é possível enviar ou alterar avaliações.');
      await page.getByRole('link', { name: 'Voltar para Sessões' }).click();
      await expect(page).toHaveURL(turma.salaAluno);
    });
  }

  test('aluno expulso perde acesso e não reingressa, com histórico preservado', async ({ page, request, browser }) => {
    const turma = await prepararTurma(request);
    const tutor = await browser.newPage();
    try {
      await login(tutor, turma.tutor);
      await expect(tutor).toHaveURL('/professor/turmas');
      await tutor.goto(turma.salaTutor);
      await tutor.getByRole('button', { name: `Opções de ${turma.aluno.nome}`, exact: true }).click();
      await tutor.getByRole('menuitem', { name: 'Remover da turma' }).click();
      await tutor.getByRole('dialog').getByRole('button', { name: 'Sim, remover aluno' }).click();
      await expect(tutor.getByText(`${turma.aluno.nome} foi removido da turma.`, { exact: true })).toBeVisible();

      await tutor.goto(`${turma.salaTutor}/alunos/${turma.aluno.id}`);
      const historico = tutor.getByRole('region', { name: 'Histórico de desempenho do aluno' });
      await expect(historico.getByTitle('Nota final da sessão')).toHaveText('8,25');
    } finally {
      await tutor.close();
    }

    await login(page, turma.aluno);
    await expect(page).toHaveURL('/aluno/turmas');
    await expect(page.getByText('Expulso', { exact: true })).toBeVisible();
    await page.goto(turma.salaAluno);
    await expect(page.getByRole('alert')).toHaveText('Você foi expulso desta turma. Não é possível visualizá-la.');
    await page.goto(`/aluno/turmas/${turma.turmaId}/problemas/${turma.problemaId}`);
    await expect(page.getByRole('alert')).toHaveText('Você foi expulso desta turma. Não é possível visualizá-la.');
    await page.getByRole('link', { name: 'Voltar para Minhas Turmas' }).click();
    await expect(page).toHaveURL('/aluno/turmas');
    expect((await request.get(turma.notaUrl, autenticado(turma.aluno))).status()).toBe(409);
    expect(await enviarConvite(page, turma)).toBe(409);
    await expect(page.getByText('Aluno foi expulso desta turma', { exact: true })).toBeVisible();

    const matricula = await conferirHistorico(request, turma, false);
    await conferirMatriculaEmVermelho(request, turma, matricula);
  });

  test('saída voluntária preserva o histórico e permite reingresso', async ({ page, request }) => {
    const turma = await prepararTurma(request);
    // A saída voluntária está disponível pela API de inscrição.
    const saida = await request.delete(`${API_URL}/api/turmas/${turma.turmaId}/inscricao`, autenticado(turma.aluno));
    expect(saida.status()).toBe(204);

    await login(page, turma.aluno);
    await expect(page).toHaveURL('/aluno/turmas');
    await page.goto(turma.salaAluno);
    await expect(page.getByRole('alert')).toHaveText('Você saiu desta turma. Não é possível visualizá-la.');

    const matricula = await conferirHistorico(request, turma, false);
    await conferirMatriculaEmVermelho(request, turma, matricula);

    expect(await enviarConvite(page, turma)).toBe(201);
    await page.goto(turma.salaAluno);
    await expect(page.getByText('Presente', { exact: true })).toBeVisible();
    const nota = await request.get(turma.notaUrl, autenticado(turma.aluno));
    expect(nota.status()).toBe(200);
    expect(await nota.json()).toMatchObject({ sessaoId: turma.sessaoId, notaFinal: 8.25 });
    await conferirHistorico(request, turma, true);
  });
});
