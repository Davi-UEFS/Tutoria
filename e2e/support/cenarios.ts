import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, FRONTEND_URL } from './ambiente.js';
import { liberarAvaliacoes } from './avaliacoes.js';

export type ModeloAvaliacao = 'RUBRICAS' | 'DIRETA';

export interface UsuarioTest {
  id: string;
  nome: string;
  email: string;
  senha: string;
  token: string;
}

export interface Cenario {
  tutor: UsuarioTest;
  alunos: UsuarioTest[];
  turmaId: string;
  codigoConvite: string;
  problemaId: string;
  sessaoId: string;
  dataPlanejada: string;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  modeloAvaliacao: ModeloAvaliacao;
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function json<T>(response: { ok(): boolean; json(): Promise<T>; status(): number }, contexto: string): Promise<T> {
  if (!response.ok()) throw new Error(`${contexto}: HTTP ${response.status()}`);
  return response.json();
}

export async function criarUsuario(request: APIRequestContext, tipo: 'tutor' | 'aluno'): Promise<UsuarioTest> {
  const resposta = await request.post(`${API_URL}/api/test-support/${tipo}`);
  const usuario = await json<{ id: string; nome: string; email: string; senha: string; token: string }>(
    resposta,
    `Criar ${tipo}`,
  );
  return usuario;
}

export async function criarCenario(
  request: APIRequestContext,
  quantidadeAlunos = 3,
  modelo: ModeloAvaliacao = 'RUBRICAS',
): Promise<Cenario> {
  const tutor = await criarUsuario(request, 'tutor');
  const turmaResposta = await request.post(`${API_URL}/api/test-support/turma2problemas2sessoes`, {
    headers: auth(tutor.token),
  });
  const turma = await json<{
    turmaId: string;
    codigoConvite: string;
    problemaIds: string[];
    sessaoIds: string[];
  }>(turmaResposta, 'Criar turma e cenário');

  const alunos: UsuarioTest[] = [];
  for (let i = 0; i < quantidadeAlunos; i++) {
    const aluno = await criarUsuario(request, 'aluno');
    const ingresso = await request.post(`${API_URL}/api/turmas/inscricao`, {
      headers: auth(aluno.token),
      data: { codigoConvite: turma.codigoConvite },
    });
    await json(ingresso, `Inscrever aluno ${i + 1}`);
    alunos.push(aluno);
  }

  const sessaoResposta = await request.get(`${API_URL}/api/sessoes/${turma.sessaoIds[0]}`, {
    headers: auth(tutor.token),
  });
  const sessao = await json<{ dataPlanejada: string }>(sessaoResposta, 'Buscar sessão');

  const atualizar = await request.put(`${API_URL}/api/sessoes`, {
    headers: auth(tutor.token),
    data: {
      sessao: turma.sessaoIds[0],
      problema: turma.problemaIds[0],
      dataPlanejada: sessao.dataPlanejada,
      status: 'EM_ANDAMENTO',
      autoavaliacao: true,
      avaliacaoPares: true,
      observacaoGeral: null,
      modeloAvaliacao: modelo,
    },
  });
  await json(atualizar, 'Abrir sessão');

  return {
    tutor,
    alunos,
    turmaId: turma.turmaId,
    codigoConvite: turma.codigoConvite,
    problemaId: turma.problemaIds[0],
    sessaoId: turma.sessaoIds[0],
    dataPlanejada: sessao.dataPlanejada,
    autoavaliacao: true,
    avaliacaoPares: true,
    modeloAvaliacao: modelo,
  };
}

export async function login(page: Page, usuario: UsuarioTest): Promise<void> {
  const perfil = await page.context().request.get(`${API_URL}/api/usuarios/me`, {
    headers: auth(usuario.token),
  });
  if (!perfil.ok()) throw new Error(`Buscar perfil: HTTP ${perfil.status()}`);
  const dadosPerfil = await perfil.json() as { email: string };
  await page.goto(`${FRONTEND_URL}/login`);
  await page.getByPlaceholder('nome@exemplo.com').fill(dadosPerfil.email);
  await page.getByPlaceholder('Digite sua senha').fill(usuario.senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForLoadState('networkidle');
}

export async function registrarChamada(
  request: APIRequestContext,
  cenario: Cenario,
  estados: Array<{ presente: boolean; faltaJustificada?: boolean; papelId?: string | null }> =
    cenario.alunos.map(() => ({ presente: true })),
): Promise<void> {
  const resposta = await request.post(`${API_URL}/api/chamada`, {
    headers: auth(cenario.tutor.token),
    data: {
      sessaoId: cenario.sessaoId,
      notaTutorSessao: null,
      notaSessaoFinal: null,
      participacoes: cenario.alunos.map((aluno, i) => ({
        alunoId: aluno.id,
        presente: estados[i]?.presente ?? true,
        faltaJustificada: estados[i]?.faltaJustificada ?? false,
        papelId: estados[i]?.papelId ?? null,
        observacaoIndividual: null,
      })),
    },
  });
  if (!resposta.ok()) throw new Error(`Registrar chamada: HTTP ${resposta.status()}`);
}

export async function atualizarChamadaUI(page: Page, cenario: Cenario): Promise<void> {
  const salvar = page.getByRole('button', { name: 'Salvar chamada', exact: true });
  const atualizar = page.getByRole('button', { name: 'Atualizar chamada', exact: true });
  if (await salvar.count()) await salvar.click();
  else if (await atualizar.count()) await atualizar.click();
  else throw new Error('Não foi encontrado botão para salvar ou atualizar a chamada');
  await page.getByText(/(Chamada registrada|Chamada atualizada) com sucesso!/, { exact: true }).waitFor();
}

export async function avaliarDireto(
  request: APIRequestContext,
  cenario: Cenario,
  alunoId: string,
  nota: number,
): Promise<void> {
  const resposta = await request.put(
    `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/${alunoId}/nota-direta`,
    { headers: auth(cenario.tutor.token), data: { nota } },
  );
  await json(resposta, 'Lançar nota direta');
}

export async function avaliarTodosDireto(
  request: APIRequestContext,
  cenario: Cenario,
  nota = 10,
): Promise<void> {
  for (const aluno of cenario.alunos) {
    await avaliarDireto(request, cenario, aluno.id, nota);
  }
}

export async function submeterAutoavaliacao(
  request: APIRequestContext,
  cenario: Cenario,
  aluno: UsuarioTest,
  nota: number,
  justificativa: string | null = null,
): Promise<void> {
  await liberarAvaliacoes(request, cenario.tutor.token, cenario.sessaoId, true, false);
  const resposta = await request.put(`${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/autoavaliacao`, {
    headers: auth(aluno.token),
    data: { nota, justificativa },
  });
  await json(resposta, 'Submeter autoavaliação');
}

export async function submeterPares(
  request: APIRequestContext,
  cenario: Cenario,
  avaliador: UsuarioTest,
  avaliadoId: string,
  nota: number,
): Promise<void> {
  await liberarAvaliacoes(request, cenario.tutor.token, cenario.sessaoId, false, true);
  const resposta = await request.put(`${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/pares`, {
    headers: auth(avaliador.token),
    data: { avaliacoes: [{ avaliadoId, nota, justificativa: null }] },
  });
  await json(resposta, 'Submeter avaliação por pares');
}

export async function obterDecisao(
  request: APIRequestContext,
  cenario: Cenario,
  alunoId: string,
): Promise<{
  alunoId: string;
  excluirAutoavaliacao: boolean;
  excluirAvaliacaoPares: boolean;
  notaTutor: number | null;
  notaAutoavaliacao: number | null;
  notaAvaliacaoPares: number | null;
  notaSessaoFinal: number | null;
  notaTutorBase: number | null;
}> {
  const resposta = await request.get(
    `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/${alunoId}/decisao-notas`,
    { headers: auth(cenario.tutor.token) },
  );
  return json(resposta, 'Consultar decisão de notas');
}

export async function atualizarDecisao(
  request: APIRequestContext,
  cenario: Cenario,
  alunoId: string,
  excluirAutoavaliacao: boolean,
  excluirAvaliacaoPares: boolean,
): Promise<void> {
  const resposta = await request.put(
    `${API_URL}/api/sessoes/${cenario.sessaoId}/avaliacoes/${alunoId}/decisao-notas`,
    {
      headers: auth(cenario.tutor.token),
      data: { excluirAutoavaliacao, excluirAvaliacaoPares },
    },
  );
  await json(resposta, 'Atualizar decisão de notas');
}

export async function concluirSessao(
  request: APIRequestContext,
  cenario: Cenario,
): Promise<void> {
  const resposta = await request.put(`${API_URL}/api/sessoes`, {
    headers: auth(cenario.tutor.token),
    data: {
      sessao: cenario.sessaoId,
      problema: cenario.problemaId,
      dataPlanejada: cenario.dataPlanejada,
      status: 'CONCLUIDA',
      autoavaliacao: cenario.autoavaliacao,
      avaliacaoPares: cenario.avaliacaoPares,
      observacaoGeral: null,
      modeloAvaliacao: cenario.modeloAvaliacao,
    },
  });
  await json(resposta, 'Concluir sessão');
}

export async function configurarComponentes(
  request: APIRequestContext,
  cenario: Cenario,
  autoavaliacao: boolean,
  avaliacaoPares: boolean,
  modelo: ModeloAvaliacao = 'DIRETA',
): Promise<void> {
  const resposta = await request.put(`${API_URL}/api/sessoes`, {
    headers: auth(cenario.tutor.token),
    data: {
      sessao: cenario.sessaoId,
      problema: cenario.problemaId,
      dataPlanejada: cenario.dataPlanejada,
      status: 'EM_ANDAMENTO',
      autoavaliacao,
      avaliacaoPares,
      observacaoGeral: null,
      modeloAvaliacao: modelo,
    },
  });
  cenario.autoavaliacao = autoavaliacao;
  cenario.avaliacaoPares = avaliacaoPares;
  cenario.modeloAvaliacao = modelo;
  await json(resposta, 'Configurar componentes da sessão');
}
