import { api } from './api';

export interface Papel {
  id: string;
  nome: string;
  notaFixa: number;
}

export interface ItemChamadaResponse {
  inscricaoAtiva: boolean;
  alunoId: string;
  participacaoId?: string | null;
  nome: string;
  matricula: string;
  fotoPerfilUrl?: string | null;
  presente: boolean;
  faltaJustificada: boolean;
  papelId?: string | null;
  papelNome?: string | null;
  observacaoIndividual?: string | null;
  feedbackIndividual?: string | null;
}

export interface ChamadaResponse {
  sessaoId: string;
  turmaId: string;
  nomeTurma: string;
  dataPlanejada: string;
  horarioChamadaRealizada?: string | null;
  participacoes: ItemChamadaResponse[];
}

export interface ItemChamadaRequest {
  alunoId: string;
  presente: boolean;
  faltaJustificada: boolean;
  papelId?: string | null;
  observacaoIndividual?: string | null;
}

export interface RegistrarChamadaPayload {
  sessaoId: string;
  participacoes: ItemChamadaRequest[];
}

export const chamadaService = {
  async listarPapeis(): Promise<Papel[]> {
    const response = await api.get<Papel[]>('/api/papeis');
    return response.data;
  },

  async obterChamada(sessaoId: string): Promise<ChamadaResponse> {
    const response = await api.get<ChamadaResponse>(`/api/chamada/${sessaoId}`);
    return response.data;
  },

  async salvarChamada(payload: RegistrarChamadaPayload): Promise<void> {
    await api.post('/api/chamada', {
      ...payload,
      participacoes: payload.participacoes.map((participacao) => ({
        ...participacao,
        faltaJustificada: !participacao.presente && participacao.faltaJustificada,
      })),
    });
  },
};
