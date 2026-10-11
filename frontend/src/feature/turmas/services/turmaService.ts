// src/feature/turmas/services/turmaService.ts

import { api } from "../../../shared/services/api";
import axios from "axios";

export interface CriarTurmaPayload {
  nome: string;
  nomeDisciplina: string;
  dataInicioPeriodo: string; // YYYY-MM-DD
  dataFimPeriodo: string;    // YYYY-MM-DD
  cargaHoraria: number;
  professorId?: string | null;
  modeloEstruturalId?: string | null;
  criteriosConfigurados?: Array<{
    criterioModeloId: string;
    peso: number;
    ehBonus: boolean;
  }>;
  pesoTutor: number;
  pesoAutovaliacao: number;
  pesoAvaliacaoPares: number;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
}

export interface TurmaResponseDTO {
  id: string;
  nome: string;
  nomeDisciplina: string;
  professorNome: string;
  codigoConvite: string;
  dataInicioPeriodo: string;
  dataFimPeriodo: string;
  cargaHoraria: number;
  ativa: boolean;
  bloqueada: boolean;
  pesoTutor: number;
  pesoAutovaliacao: number;
  pesoAvaliacaoPares: number;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  criacao: string;
}

function extrairMensagemErro(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.';
    }

    const dadosErro: unknown = error.response.data;

    if (dadosErro && typeof dadosErro === 'object') {
      const camposErro = dadosErro as Record<string, unknown>;

      if (typeof camposErro.erro === 'string' && camposErro.erro.trim() !== '') {
        return camposErro.erro;
      }

      const chavesReservadas = ['timestamp', 'status', 'error', 'message', 'path'];
      for (const [chave, valor] of Object.entries(camposErro)) {
        if (!chavesReservadas.includes(chave) && typeof valor === 'string' && valor.trim() !== '') {
          return valor;
        }
      }

      if (typeof camposErro.message === 'string' && camposErro.message.trim() !== '') {
        return camposErro.message;
      }
      if (typeof camposErro.error === 'string' && camposErro.error.trim() !== '') {
        return camposErro.error;
      }
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocorreu um erro inesperado.';
}


const getHeaders = () => {
  const token = localStorage.getItem('@token') || localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : '',
  };
};

export const turmaService = {
  // POST /api/turmas
  criarTurma: async (payload: CriarTurmaPayload): Promise<TurmaResponseDTO> => {
    try {
      // O segundo argumento é o payload (objeto direto, sem JSON.stringify).
      const response = await api.post('/api/turmas', payload, {
        headers: getHeaders(),
      });

      return response.data;
    } catch (error) {
      throw new Error(extrairMensagemErro(error));
    }
  },

  // GET /api/turmas/minhas-turmas
  listarMinhasTurmas: async (
    incluirInativas = false,
    page = 0,
    size = 10
  ): Promise<{ content: TurmaResponseDTO[] }> => {
    const queryParams = new URLSearchParams({
      incluirInativas: String(incluirInativas),
      page: String(page),
      size: String(size),
      sort: 'criacao,desc',
    });

    const response = await api.get(`/api/turmas/minhas-turmas?${queryParams.toString()}`, {
      headers: getHeaders(),
    });

    return response.data;
  },
};
