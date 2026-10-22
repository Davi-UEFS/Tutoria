import { api } from '../../../shared/services/api';

export interface MeuFeedbackResponse {
    presente: boolean;
    feedbackIndividual: string | null;
}

export async function buscarMeuFeedback(sessaoId: string): Promise<MeuFeedbackResponse> {
    const resposta = await api.get<MeuFeedbackResponse>(`/api/sessoes/${sessaoId}/meu-feedback`);
    return resposta.data;
}
