import { api } from '../../../shared/services/api';
import axios from 'axios';

export interface FeedbackColetivo {
  todasSessoesConcluidas: boolean;
  texto: string | null;
  dataRegistro: string | null;
}

function extrairMensagemErro(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const dados = error.response?.data;
    if (dados && typeof dados === 'object' && 'erro' in dados && typeof dados.erro === 'string') {
      return dados.erro;
    }
  }
  return error instanceof Error ? error.message : 'Não foi possível salvar o feedback coletivo.';
}

export const feedbackColetivoService = {
  async consultar(problemaId: string): Promise<FeedbackColetivo> {
    try {
      const resposta = await api.get<FeedbackColetivo>(
        `/api/problemas/${encodeURIComponent(problemaId)}/feedback-coletivo`,
      );
      return resposta.data;
    } catch (error) {
      throw new Error(extrairMensagemErro(error));
    }
  },

  async registrar(problemaId: string, texto: string): Promise<FeedbackColetivo> {
    try {
      const resposta = await api.post<FeedbackColetivo>(
        `/api/problemas/${encodeURIComponent(problemaId)}/feedback-coletivo`,
        { texto },
      );
      return resposta.data;
    } catch (error) {
      throw new Error(extrairMensagemErro(error));
    }
  },
};
