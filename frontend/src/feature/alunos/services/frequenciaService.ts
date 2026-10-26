import { api } from '../../../shared/services/api';

export interface ItemFrequencia {
    sessaoId: string;
    problemaId: string;
    problemaNome: string;
    sessaoData: string;
    horarioChamada: string;
    presente: boolean;
    faltaJustificada: boolean;
}

export interface ResumoFrequencia {
    totalSessoes: number;
    presencas: number;
    faltas: number;
    faltasJustificadas: number;
    percentualFrequencia: number;
}

export interface FrequenciaResponse {
    resumo: ResumoFrequencia;
    historico: ItemFrequencia[];
}

export const frequenciaService = {
    async buscarGeral(): Promise<FrequenciaResponse> {
        const { data } = await api.get<FrequenciaResponse>(
            '/api/me/frequencia',
        );

        return data;
    },

    async buscarPorTurma(turmaId: string): Promise<FrequenciaResponse> {
        const { data } = await api.get<FrequenciaResponse>(
            `/api/turma/${encodeURIComponent(turmaId)}/frequencia`,
        );

        return data;
    },

    async buscarPorProblema(
        problemaId: string,
    ): Promise<FrequenciaResponse> {
        const { data } = await api.get<FrequenciaResponse>(
            `/api/problema/${encodeURIComponent(problemaId)}/frequencia`,
        );

        return data;
    },

    async buscarPorSessao(sessaoId: string): Promise<ItemFrequencia> {
        const { data } = await api.get<ItemFrequencia>(
            `/api/sessao/${encodeURIComponent(sessaoId)}/frequencia`,
        );

        return data;
    },
};