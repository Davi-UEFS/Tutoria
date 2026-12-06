import { expect, test, type APIRequestContext } from '@playwright/test';

import { prepararTurma } from '../support/turmas.js';
import { realizarLogin } from '../support/autenticacao.js';
import { criarUsuario } from '../support/usuarios.js';
import { inscreverAluno } from '../support/inscricoes.js';

import {
  criarProblema,
  gerarDadosProblema,
  adicionarDias,
  buscarProblema,
  listarProblemas,
  abrirPaginaProblemas,
} from '../support/problemas.js';

import {
  criarSessao,
  buscarSessao,
  concluirSessao,
  listarSessoesDoProblema,
  abrirPaginaSessoes,
  localizarCardSessaoPlanejada,
  verificarDataCardSessao,
} from '../support/sessoes.js';

import {
  arquivarTurmaPelaInterface,
  verificarTurmaArquivada,
  verificarTurmaInativaNaInterface,
  arquivarProblemaPelaInterface,
  arquivarSessaoPelaInterface,
} from '../support/arquivamento.js';

import { API_URL } from '../support/ambiente.js';

import { registrarChamada, avaliarAluno, enviarAutoavaliacao, enviarAvaliacaoPar, buscarAvaliacaoAluno, liberarAvaliacoes } from '../support/avaliacoes.js';

async function prepararProblema(request: APIRequestContext, cenario: string) {
  const contexto = await prepararTurma(request, cenario);
  const { tutor, turma } = contexto;
  const problema = await criarProblema(request, tutor.token, turma.id,
      gerarDadosProblema(cenario, turma.dataInicioPeriodo, 5, 15));
  return { ...contexto, problema };
}

type Contexto = Awaited<ReturnType<typeof prepararProblema>>;

async function prepararSessao(request: APIRequestContext, c: Contexto, dia: number, status: 'PLANEJADA' | 'EM_ANDAMENTO' = 'PLANEJADA') {
  return criarSessao(request, c.tutor.token, {
    problema: c.problema.id, dataPlanejada: adicionarDias(c.turma.dataInicioPeriodo, dia),
    status, autoavaliacao: true, avaliacaoPares: true, modeloAvaliacao: 'RUBRICAS',
  });
}

async function prepararAlunos(request: APIRequestContext, c: Contexto) {
  const alunos = [];
  for (let i = 0; i < 2; i++) {
    const aluno = await criarUsuario(request, 'aluno');
    const inscricao = await inscreverAluno(request, aluno.token, c.turma.codigoConvite);
    alunos.push({ ...aluno, id: inscricao.aluno_id });
  }
  return alunos;
}

async function prepararSessaoAvaliada(request: APIRequestContext, c: Contexto, alunos: Awaited<ReturnType<typeof prepararAlunos>>, dia: number, auto: number, pares: number) {
  const sessao = await prepararSessao(request, c, dia, 'EM_ANDAMENTO');
  await registrarChamada(request, c.tutor.token, sessao.id, alunos.map(a => a.id));
  await liberarAvaliacoes(request, c.tutor.token, sessao.id);
  for (const aluno of alunos) {
    await avaliarAluno(request, c.tutor.token, sessao.id, aluno.id, c.modelo.criterios.map(x => x.id));
    await enviarAutoavaliacao(request, aluno.token, sessao.id, auto);
    await enviarAvaliacaoPar(request, aluno.token, sessao.id, alunos.find(a => a.id !== aluno.id)!.id, pares);
  }
  return concluirSessao(request, c.tutor.token, sessao);
}

async function verificarMedias(request: APIRequestContext, c: Contexto, token: string, media: number, ids: string[]) {
  for (const caminho of [`problemas/${c.problema.id}`, `turmas/${c.turma.id}`]) {
    const resposta = await request.get(`${API_URL}/api/alunos/me/${caminho}/notas`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    await expect(resposta).toBeOK();
    const notas = await resposta.json();
    expect(notas.resumo.mediaFinal).toBe(media);
    expect(notas.resumo.sessoesComNotaFinal).toBe(ids.length);
    expect(notas.historico.map((x: { sessaoId: string }) => x.sessaoId).sort()).toEqual([...ids].sort());
  }
}

test.describe('B06 - Arquivamento', () => {
  test.setTimeout(120_000);

  test('tutor arquiva turma sem registros', async ({
                                                     page,
                                                     request,
                                                   }) => {
    const { tutor, turma } = await prepararTurma(
        request,
        'B06 turma vazia'
    );

    await realizarLogin(page, tutor);

    // Antes do arquivamento, a turma deve estar ativa.
    await expect(
        page.getByText(turma.nome, { exact: true })
    ).toBeVisible();

    await expect(
        page.getByText('Ativa', { exact: true })
    ).toBeVisible();

    await arquivarTurmaPelaInterface(page, turma.id, turma.nome);

    // Somente depois verificamos se está inativa.
    await verificarTurmaInativaNaInterface(page, turma.nome);

    await verificarTurmaArquivada(
        request,
        tutor.token,
        turma.id
    );

    await page.reload({
      waitUntil: 'domcontentloaded',
    });

    await verificarTurmaInativaNaInterface(page, turma.nome);
  });

  test('tutor arquiva turma preservando seus registros', async ({
                                                                  page,
                                                                  request,
                                                                }) => {
    const { tutor, turma } = await prepararTurma(
        request,
        'B06 turma com registros'
    );

    const aluno = await criarUsuario(request, 'aluno');

    const inscricao = await inscreverAluno(
        request,
        aluno.token,
        turma.codigoConvite
    );

    const problema = await criarProblema(
        request,
        tutor.token,
        turma.id,
        gerarDadosProblema(
            'B06',
            turma.dataInicioPeriodo,
            5,
            15
        )
    );

    const sessao = await criarSessao(
        request,
        tutor.token,
        {
          problema: problema.id,
          dataPlanejada: adicionarDias(
              turma.dataInicioPeriodo,
              8
          ),
          status: 'PLANEJADA',
          autoavaliacao: true,
          avaliacaoPares: true,
          modeloAvaliacao: 'RUBRICAS',
        }
    );

    const headers = {
      Authorization: `Bearer ${tutor.token}`,
    };

    const urlAlunos =
        `${API_URL}/api/turmas/${turma.id}/alunos`;

    const respostaAntes = await request.get(urlAlunos, {
      headers,
      params: {
        incluirHistorico: true,
        size: 100,
      },
    });

    await expect(respostaAntes).toBeOK();

    const alunosAntes = await respostaAntes.json();

    expect(alunosAntes.totalElements).toBe(1);
    expect(inscricao.aluno_id).toBeTruthy();

    await realizarLogin(page, tutor);

    await arquivarTurmaPelaInterface(page, turma.id, turma.nome);

    await verificarTurmaInativaNaInterface(page, turma.nome);

    await verificarTurmaArquivada(
        request,
        tutor.token,
        turma.id
    );

    // Verifica a preservação do problema.
    const problemaPreservado = await buscarProblema(
        request,
        tutor.token,
        problema.id
    );

    expect(problemaPreservado).toEqual(problema);

    // Verifica a preservação da sessão.
    const sessaoPreservada = await buscarSessao(
        request,
        tutor.token,
        sessao.id
    );

    expect(sessaoPreservada).toEqual(sessao);

    // Verifica a preservação da inscrição.
    const respostaDepois = await request.get(urlAlunos, {
      headers,
      params: {
        incluirHistorico: true,
        size: 100,
      },
    });

    await expect(respostaDepois).toBeOK();

    const alunosDepois = await respostaDepois.json();

    expect(alunosDepois.content).toEqual(
        alunosAntes.content
    );
  });

  test('tutor arquiva problema sem sessões', async ({ page, request }) => {
    const c = await prepararProblema(request, 'B06 problema vazio');
    await realizarLogin(page, c.tutor);
    await abrirPaginaProblemas(page, c.turma.id);
    await arquivarProblemaPelaInterface(page, c.problema.titulo, c.problema.id);
    await expect(page.getByText('Nenhum problema cadastrado', { exact: true })).toBeVisible();
    expect(await listarProblemas(request, c.tutor.token, c.turma.id)).toEqual([]);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Nenhum problema cadastrado', { exact: true })).toBeVisible();
  });

  test('tutor arquiva problema e preserva sessões e avaliações', async ({ page, request }) => {
    const c = await prepararProblema(request, 'B06 problema avaliado');
    const alunos = await prepararAlunos(request, c);
    const concluida = await prepararSessaoAvaliada(request, c, alunos, 8, 8, 6);
    const planejada = await prepararSessao(request, c, 10);
    const antes = await buscarAvaliacaoAluno(request, c.tutor.token, concluida.id, alunos[0].id);
    expect(antes.notaSessaoFinal).toBe(8.5);
    await realizarLogin(page, c.tutor);
    await abrirPaginaProblemas(page, c.turma.id);
    await arquivarProblemaPelaInterface(page, c.problema.titulo, c.problema.id);
    await expect(page.getByText('Nenhum problema cadastrado', { exact: true })).toBeVisible();
    expect(await listarProblemas(request, c.tutor.token, c.turma.id)).toEqual([]);
    expect(await listarSessoesDoProblema(request, c.tutor.token, c.problema.id)).toEqual([]);
    for (const sessao of [concluida, planejada]) {
      expect(await buscarSessao(request, c.tutor.token, sessao.id)).toEqual({ ...sessao, status: 'ARQUIVADA' });
    }
    expect(await buscarAvaliacaoAluno(request, c.tutor.token, concluida.id, alunos[0].id)).toEqual(antes);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Nenhum problema cadastrado', { exact: true })).toBeVisible();
  });

  test('tutor arquiva sessão sem avaliações', async ({ page, request }) => {
    const c = await prepararProblema(request, 'B06 sessão vazia');
    const sessao = await prepararSessao(request, c, 8);
    await realizarLogin(page, c.tutor);
    await abrirPaginaSessoes(page, c.turma.id);
    await verificarDataCardSessao(localizarCardSessaoPlanejada(page, 'Sessão 01'), sessao.dataPlanejada);
    await arquivarSessaoPelaInterface(page, 'Sessão 01', sessao.id);
    await expect(page.getByText('Nenhuma sessão encontrada', { exact: true })).toBeVisible();
    expect(await listarSessoesDoProblema(request, c.tutor.token, c.problema.id)).toEqual([]);
    expect(await buscarSessao(request, c.tutor.token, sessao.id)).toEqual({ ...sessao, status: 'ARQUIVADA' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Nenhuma sessão encontrada', { exact: true })).toBeVisible();
  });

  test('tutor arquiva sessão avaliada e recalcula médias', async ({ page, request }) => {
    const c = await prepararProblema(request, 'B06 médias');
    const alunos = await prepararAlunos(request, c);
    const primeira = await prepararSessaoAvaliada(request, c, alunos, 8, 8, 6);
    const segunda = await prepararSessaoAvaliada(request, c, alunos, 10, 4, 2);
    const antes = await buscarAvaliacaoAluno(request, c.tutor.token, segunda.id, alunos[0].id);
    expect(antes.notaSessaoFinal).toBe(6.5);
    expect((await buscarAvaliacaoAluno(request, c.tutor.token, primeira.id, alunos[0].id)).notaSessaoFinal).toBe(8.5);
    for (const aluno of alunos) await verificarMedias(request, c, aluno.token, 7.5, [primeira.id, segunda.id]);

    await realizarLogin(page, c.tutor);
    await abrirPaginaSessoes(page, c.turma.id);
    await verificarDataCardSessao(localizarCardSessaoPlanejada(page, 'Sessão 02'), segunda.dataPlanejada);
    await arquivarSessaoPelaInterface(page, 'Sessão 02', segunda.id);

    expect(await buscarSessao(request, c.tutor.token, segunda.id)).toEqual({ ...segunda, status: 'ARQUIVADA' });
    expect(await listarSessoesDoProblema(request, c.tutor.token, c.problema.id)).toEqual([primeira]);
    expect(await buscarAvaliacaoAluno(request, c.tutor.token, segunda.id, alunos[0].id)).toEqual(antes);

    for (const aluno of alunos) await verificarMedias(request, c, aluno.token, 8.5, [primeira.id]);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await verificarDataCardSessao(localizarCardSessaoPlanejada(page, 'Sessão 01'), primeira.dataPlanejada);
    await expect(page.getByText('Sessão 02', { exact: true })).toHaveCount(0);
  });
});
