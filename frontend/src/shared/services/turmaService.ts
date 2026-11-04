import { api } from "./api";
import axios from "axios";

export interface RubricaConfigurada {
  rubricaModeloId: string;
  nivelOrdem: number;
  descricaoCustomizada: string;
  percentual: number;
}

export interface CriterioConfigurado {
  criterioModeloId: string;
  nome: string;
  descricao: string;
  peso: number;
  rubricas: RubricaConfigurada[];
}

export interface RubricaPayload {
  rubricaModeloId?: string;
  nivelOrdem: number;
  descricaoCustomizada: string;
  percentual?: number;
}

export interface ConfigurarCriterioPayload {
  criterioModeloId: string;
  peso: number;
  ehBonus: boolean;
  rubricas?: RubricaPayload[];
}

export interface CriarTurmaPayload {
  nome: string;
  nomeDisciplina: string;
  dataInicioPeriodo: string; // YYYY-MM-DD
  dataFimPeriodo: string;    // YYYY-MM-DD
  cargaHoraria: number;
  professorId?: string | null;
  modeloEstruturalId?: string | null;
  criteriosConfigurados?: ConfigurarCriterioPayload[];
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
  linkAcesso?: string | null;
  modeloId?: string | null;
}

export interface AtualizarTurmaPayload {
  nome: string;
  nomeDisciplina: string;
  dataInicioPeriodo: string;
  dataFimPeriodo: string;
  cargaHoraria: number;
  pesoTutor: number;
  pesoAutovaliacao: number;
  pesoAvaliacaoPares: number;
  autoavaliacao: boolean;
  avaliacaoPares: boolean;
  ativa: boolean;
  criteriosConfigurados?: ConfigurarCriterioPayload[];
  modeloId?: string | null;
}

export interface AlunoTurmaDTO {
  id: string;
  nome: string;
  fotoPerfilUrl: string;
  matricula: string | null;
}

export interface Pagina<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    [key: string]: unknown;
  };
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export class TurmaApiError extends Error {
  fieldErrors: Record<string, string>;

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'TurmaApiError';
    this.fieldErrors = fieldErrors;
  }
}

function extrairDetalhesErro(error: unknown): {
  message: string;
  fieldErrors: Record<string, string>;
} {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return {
        message: 'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.',
        fieldErrors: {},
      };
    }

    const dadosErro: unknown = error.response.data;
    const fieldErrors: Record<string, string> = {};

    if (dadosErro && typeof dadosErro === 'object') {
      const camposErro = dadosErro as Record<string, unknown>;

      if (typeof camposErro.erro === 'string' && camposErro.erro.trim() !== '') {
        return { message: camposErro.erro, fieldErrors };
      }

      const chavesReservadas = ['timestamp', 'status', 'error', 'message', 'path'];
      for (const [chave, valor] of Object.entries(camposErro)) {
        if (!chavesReservadas.includes(chave) && typeof valor === 'string' && valor.trim() !== '') {
          fieldErrors[chave] = valor;
        }
      }

      if (typeof camposErro.message === 'string' && camposErro.message.trim() !== '') {
        return { message: camposErro.message, fieldErrors };
      }
      if (typeof camposErro.error === 'string' && camposErro.error.trim() !== '') {
        return { message: camposErro.error, fieldErrors };
      }

      const primeiraMensagem = Object.values(fieldErrors)[0];
      if (primeiraMensagem) {
        return { message: primeiraMensagem, fieldErrors };
      }
    }
  }

  if (error instanceof Error) {
    return { message: error.message, fieldErrors: {} };
  }

  return { message: 'Ocorreu um erro inesperado.', fieldErrors: {} };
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
      const detalhes = extrairDetalhesErro(error);
      throw new TurmaApiError(detalhes.message, detalhes.fieldErrors);
    }
  },

  // GET /api/turmas/minhas-turmas
  listarMinhasTurmas: async (
      incluirInativas = false,
      page = 0,
      size = 10
  ): Promise<Pagina<TurmaResponseDTO>> => {
    const queryParams = new URLSearchParams({
      incluirInativas: String(incluirInativas),
      page: String(page),
      size: String(size),
      sort: 'criacao,desc',
    });

    const response = await api.get(
        `/api/turmas/minhas-turmas?${queryParams.toString()}`,
        {
          headers: getHeaders(),
        }
    );

    return response.data;
  },

  // GET /api/turmas/{id}
  buscarPorId: async (id: string): Promise<TurmaResponseDTO> => {
    try {
      const response = await api.get(`/api/turmas/${id}`, {
        headers: getHeaders(),
      });
      return response.data;
    } catch (error) {
      const detalhes = extrairDetalhesErro(error);
      throw new TurmaApiError(detalhes.message, detalhes.fieldErrors);
    }
  },

  buscarConfiguracaoAvaliacao: async (id: string): Promise<CriterioConfigurado[]> => {
    try {
      const response = await api.get(`/api/turmas/${id}/configuracao-avaliacao`, {
        headers: getHeaders(),
      });
      return response.data;
    } catch (error) {
      const detalhes = extrairDetalhesErro(error);
      throw new TurmaApiError(detalhes.message, detalhes.fieldErrors);
    }
  },

  atualizarTurma: async (id: string, payload: AtualizarTurmaPayload): Promise<TurmaResponseDTO> => {
    try {
      const response = await api.put(`/api/turmas/${id}`, payload, {
        headers: getHeaders(),
      });
      return response.data;
    } catch (error) {
      const detalhes = extrairDetalhesErro(error);
      throw new TurmaApiError(detalhes.message, detalhes.fieldErrors);
    }
  },

  arquivarTurma: async (id: string): Promise<void> => {
    try {
      await api.delete(`/api/turmas/${id}`, {
        headers: getHeaders(),
      });
    } catch (error) {
      const detalhes = extrairDetalhesErro(error);
      throw new TurmaApiError(detalhes.message, detalhes.fieldErrors);
    }
  },

  listarAlunosDaTurma: async (turmaId: string): Promise<AlunoTurmaDTO[]> => {
    try {
      const response = await api.get(`/api/turmas/${turmaId}/alunos`, {
        headers: getHeaders(),
      });
      return response.data.content || [];
    } catch (error) {
      const detalhes = extrairDetalhesErro(error);
      throw new TurmaApiError(detalhes.message, detalhes.fieldErrors);
    }
  },

};
