import { api } from './api';
import axios from 'axios';

export interface ItemAvaliacaoPayload {
  criterioModeloId: string;
  nivelOrdem: number;
}

export interface AvaliarAlunoPayload {
  itens: ItemAvaliacaoPayload[];
}

export interface FeedbackIndividualPayload {
  feedbackIndividual: string;
}

export interface ItemAvaliacaoResponse {
  criterioModeloId: string;
  nivelOrdem: number;
  percentual: number;
  pesoCriterioMomento: number;
  valorCalculado: number;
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

export const avaliacaoService = {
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

  async salvarFeedback(
    sessaoId: string,
    alunoId: string,
    payload: FeedbackIndividualPayload
  ): Promise<void> {
    try {
      await api.put(`/api/sessoes/${sessaoId}/feedback/${alunoId}`, payload);
    } catch (error) {
      throw new Error(mensagemErro(error));
    }
  },
};
