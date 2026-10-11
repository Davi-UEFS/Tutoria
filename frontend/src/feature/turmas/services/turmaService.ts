// src/feature/turmas/services/turmaService.ts

import { api } from "../../../shared/services/api";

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
    // Correção: O segundo argumento é o payload (objeto direto, sem JSON.stringify)
    // O terceiro argumento contém a propriedade headers
    const response = await api.post('/api/turmas', payload, {
      headers: getHeaders(),
    });

    return response.data;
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
