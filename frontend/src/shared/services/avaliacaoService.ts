import { api } from './api';
import axios from 'axios';

export interface ItemAvaliacaoPayload {
  criterioModeloId: string;
  nivelOrdem: number;
}

export interface AvaliarAlunoPayload {
  itens: ItemAvaliacaoPayload[];
  nivelAvaliacaoPapel: number | null;
}

export interface RubricaPapelResponse {
  nivelOrdem: number;
  percentual: number;
  descricao: string;
}

export interface ItemAvaliacaoResponse {
  criterioModeloId: string;
  nivelOrdem: number;
  percentual: number;
  pesoCriterioMomento: number;
  valorCalculado: number;
}

export interface PesoRubricaSessao {
  criterioModeloId: string;
  nome: string;
  peso: number;
}

export interface PesosRubricasSessaoResponse {
  criterios: PesoRubricaSessao[];
}

export interface AvaliacaoAlunoResponse {
  sessaoId: string;
  alunoId: string;
  presente: boolean;
  itens: ItemAvaliacaoResponse[];
  notaTutorSessao: number | null;
  papelNome: string | null;
  notaFixaPapel: number | null;
  notaComPapel: number | null;
  notaSessaoFinal: number | null;
  bonusPapelMaximo: number | null;
  nivelAvaliacaoPapel: number | null;
  percentualAvaliacaoPapel: number | null;
  descricaoAvaliacaoPapel: string | null;
  bonusPapel: number | null;
  rubricasPapel: RubricaPapelResponse[];
}

export interface DadosNotaRevisaoAluno {
  alunoId: string;
  notaTutor: number | null;
  notaAutoavaliacao: number | null;
  notaAvaliacaoPares: number | null;
  notaSessaoFinal: number | null;
  pesoNotaTutor: number | null;
  pesoAutoavaliacao: number | null;
  pesoAvaliacaoPares: number | null;
}

export interface ItemSalvarRevisaoAlunoPayload {
  alunoId: string;
  pesoNotaTutor: number | null;
  pesoAutoavaliacao: number | null;
  pesoAvaliacaoPares: number | null;
  notaSessaoFinal: number | null;
}

export interface SalvarRevisaoNotasPayload {
  sessaoId: string;
  alunos: ItemSalvarRevisaoAlunoPayload[];
}

function mensagemErro(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const dados = error.response?.data;
    if (dados && typeof dados === 'object') {
      const resposta = dados as Record<string, unknown>;
      if (typeof resposta.erro === 'string' && resposta.erro.trim()) return resposta.erro;
      if (typeof resposta.message === 'string' && resposta.message.trim()) return resposta.message;
    }
  }
  return error instanceof Error ? error.message : 'Ocorreu um erro ao acessar a avaliação.';
}

export interface DecisaoNotas {
  alunoId: string;
  excluirAutoavaliacao: boolean;
  excluirAvaliacaoPares: boolean;
  notaTutor: number | null;
  notaAutoavaliacao: number | null;
  notaAvaliacaoPares: number | null;
  notaSessaoFinal: number | null;
  papelNome: string | null;
  bonusPapelMaximo: number | null;
  nivelAvaliacaoPapel: number | null;
  bonusPapel: number | null;
  notaTutorBase: number | null;
  justificativaAutoavaliacao: string | null;
}

export const avaliacaoService = {
  async obterPesosRubricasSessao(sessaoId: string): Promise<PesosRubricasSessaoResponse> {
    const { data } = await api.get<PesosRubricasSessaoResponse>(
      `/api/sessoes/${sessaoId}/pesos-rubricas`
    );
    return data;
  },
  async atualizarPesosRubricasSessao(
    sessaoId: string,
    criterios: Pick<PesoRubricaSessao, 'criterioModeloId' | 'peso'>[]
  ): Promise<PesosRubricasSessaoResponse> {
    const { data } = await api.put<PesosRubricasSessaoResponse>(
      `/api/sessoes/${sessaoId}/pesos-rubricas`,
      { criterios }
    );
    return data;
  },
  async salvarNotaDireta(sessaoId: string, alunoId: string, nota: number): Promise<AvaliacaoAlunoResponse> {
    try {
      const { data } = await api.put<AvaliacaoAlunoResponse>(`/api/sessoes/${sessaoId}/avaliacoes/${alunoId}/nota-direta`, { nota });
      return data;
    } catch (error) { throw new Error(mensagemErro(error)); }
  },
  async obterDecisaoNotas(sessaoId: string, alunoId: string): Promise<DecisaoNotas> {
    const { data } = await api.get<DecisaoNotas>(`/api/sessoes/${sessaoId}/avaliacoes/${alunoId}/decisao-notas`);
    return data;
  },

  async atualizarDecisaoNotas(sessaoId: string, alunoId: string, decisao: Pick<DecisaoNotas, 'excluirAutoavaliacao' | 'excluirAvaliacaoPares'>): Promise<DecisaoNotas> {
    const { data } = await api.put<DecisaoNotas>(`/api/sessoes/${sessaoId}/avaliacoes/${alunoId}/decisao-notas`, decisao);
    return data;
  },
  async avaliarAluno(
    sessaoId: string,
    alunoId: string,
    payload: AvaliarAlunoPayload
  ): Promise<AvaliacaoAlunoResponse> {
    try {
      const response = await api.put<AvaliacaoAlunoResponse>(
        `/api/sessoes/${sessaoId}/avaliacoes/${alunoId}`,
        payload
      );
      return response.data;
    } catch (error) {
      throw new Error(mensagemErro(error));
    }
  },

  async obterAvaliacao(
    sessaoId: string,
    alunoId: string
  ): Promise<AvaliacaoAlunoResponse> {
    try {
      const response = await api.get<AvaliacaoAlunoResponse>(
        `/api/sessoes/${sessaoId}/avaliacoes/${alunoId}`
      );
      return response.data;
    } catch (error) {
      throw new Error(mensagemErro(error));
    }
  },

  async obterRevisaoNotasSessao(
    turmaId: string,
    sessaoId: string,
    alunosIds: string[],
    avaliacoesTutor: Record<string, AvaliacaoAlunoResponse>
  ): Promise<Record<string, DadosNotaRevisaoAluno>> {
    // 1. Tenta primeiro o endpoint dedicado da revisão (quando implementado no backend)
    try {
      const { data } = await api.get<DadosNotaRevisaoAluno[]>(
        `/api/sessoes/${sessaoId}/revisao-notas`
      );
      return Object.fromEntries(data.map((item) => [item.alunoId, item]));
    } catch {
      // Enquanto o endpoint dedicado não existir no back, busca apenas dados reais dos endpoints atuais (sem calcular nada no front)
    }

    const [autoResp, histResp, turmaResp] = await Promise.allSettled([
      api.get<{
        autoavaliacoes: { avaliadoId: string; notaEfetiva: number | null }[];
      }>(`/api/sessoes/${sessaoId}/avaliacoes/autoavaliacao/todas`),
      api.get<{
        alunos: {
          alunoId: string;
          notasDaTurma?: {
            historico?: {
              sessaoId: string;
              notaFinal: number | null;
              notaTutor: number | null;
              notaTutorComPapel: number | null;
              notaAuto: number | null;
              notaPares: number | null;
              pesoNotaTutor: number | null;
              pesoNotaAutoavaliacao: number | null;
              pesoNotaAvaliacaoPares: number | null;
            }[];
          };
        }[];
      }>(`/api/turmas/${turmaId}/historico-desempenho`),
      api.get<{
        pesoTutor: number | null;
        pesoAutovaliacao: number | null;
        pesoAvaliacaoPares: number | null;
      }>(`/api/turmas/${turmaId}`),
    ]);

    const turmaDados = turmaResp.status === 'fulfilled' ? turmaResp.value.data : null;
    const resultadoPorAluno: Record<string, DadosNotaRevisaoAluno> = {};

    alunosIds.forEach((alunoId) => {
      const resTutor = avaliacoesTutor[alunoId];
      const notaTutorSalva = resTutor
        ? (resTutor.notaComPapel ?? resTutor.notaTutorSessao)
        : null;

      const autoDoBanco =
        autoResp.status === 'fulfilled'
          ? (autoResp.value.data.autoavaliacoes.find((a) => a.avaliadoId === alunoId)?.notaEfetiva ?? null)
          : null;

      const itemHist =
        histResp.status === 'fulfilled'
          ? histResp.value.data.alunos
            .find((a) => a.alunoId === alunoId)
            ?.notasDaTurma?.historico?.find((h) => h.sessaoId === sessaoId)
          : undefined;

      resultadoPorAluno[alunoId] = {
        alunoId,
        notaTutor: itemHist?.notaTutorComPapel ?? itemHist?.notaTutor ?? notaTutorSalva,
        notaAutoavaliacao: autoDoBanco ?? itemHist?.notaAuto ?? null,
        notaAvaliacaoPares: itemHist?.notaPares ?? null,
        notaSessaoFinal: itemHist?.notaFinal ?? null,
        pesoNotaTutor: itemHist?.pesoNotaTutor ?? turmaDados?.pesoTutor ?? null,
        pesoAutoavaliacao: itemHist?.pesoNotaAutoavaliacao ?? turmaDados?.pesoAutovaliacao ?? null,
        pesoAvaliacaoPares: itemHist?.pesoNotaAvaliacaoPares ?? turmaDados?.pesoAvaliacaoPares ?? null,
      };
    });

    return resultadoPorAluno;
  },

  async salvarRevisaoNotasSessao(
    sessaoId: string,
    payload: SalvarRevisaoNotasPayload
  ): Promise<DadosNotaRevisaoAluno[] | null> {
    try {
      const { data } = await api.put<DadosNotaRevisaoAluno[]>(
        `/api/sessoes/${sessaoId}/revisao-notas`,
        payload
      );
      return data;
    } catch {
      return null;
    }
  },
};
