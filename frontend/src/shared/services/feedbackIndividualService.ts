import { api } from './api';
import axios from 'axios';

export interface FeedbackIndividualPayload {
    feedbackIndividual: string;
}

export interface MeuFeedbackResponse {
    presente: boolean;
    faltaJustificada: boolean;
    notaSessaoFinal: number | null;
    feedbackIndividual: string | null;
    tutorFotoPerfilUrl: string | null;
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

export async function buscarMeuFeedback(
    sessaoId: string,
): Promise<MeuFeedbackResponse> {
    const resposta = await api.get<MeuFeedbackResponse>(
        `/api/sessoes/${encodeURIComponent(sessaoId)}/meu-feedback`,
    );

    return resposta.data;
}

export async function salvarFeedback(
    sessaoId: string,
    alunoId: string,
    payload: FeedbackIndividualPayload,
): Promise<void> {
    try {
        await api.put(`/api/sessoes/${sessaoId}/feedback/${alunoId}`, payload);
    } catch (error) {
        throw new Error(mensagemErro(error));
    }
}
