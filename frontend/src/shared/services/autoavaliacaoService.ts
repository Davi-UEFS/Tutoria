import axios from 'axios';
import { api } from './api';
import type { AlunoTurmaResponse } from './inscricaoService';

export class AutoavaliacaoApiError extends Error {
    status?: number;
    data?: unknown;

    constructor(message: string, status?: number, data?: unknown) {
        super(message);
        this.name = 'AutoavaliacaoApiError';
        this.status = status;
        this.data = data;
    }
}

export interface AutoavaliacaoRequestDTO {
    nota: number;
    justificativa?: string;
}

export interface NotaColegaRequestDTO {
    avaliadoId: string;
    nota: number;
    justificativa?: string;
}

export interface AvaliacaoParesLoteRequestDTO {
    avaliacoes: NotaColegaRequestDTO[];
}

export interface AvaliacaoParResponseDTO {
    id: string;
    sessaoId: string;
    avaliadorId: string;
    avaliadoId: string;
    nota: number;
    notaRetificada: number | null;
    notaEfetiva: number;
    justificativaAluno: string | null;
    justificativaTutor: string | null;
    dataSubmissao: string;
    dataAtualizacao: string | null;
    dataRetificacao: string | null;
    autoavaliacao: boolean;
    status: string;
}

export interface MinhasAvaliacoesResponseDTO {
    autoavaliacaoLiberada: boolean;
    avaliacaoParesLiberada: boolean;
    autoavaliacaoEditavel: boolean;
    paresEditavel: boolean;
    autoavaliacao: AvaliacaoParResponseDTO | null;
    avaliacoesColegas: AvaliacaoParResponseDTO[];
    colegasPendentes: string[];
    colegas: AlunoTurmaResponse[];
}

export interface ProgressoAvaliacaoSessaoResponseDTO {
    autoavaliacaoHabilitada: boolean;
    autoavaliacaoAberta: boolean;
    avaliacaoParesHabilitada: boolean;
    avaliacaoParesAberta: boolean;
    alunos: {
        alunoId: string;
        autoavaliacaoEnviada: boolean;
        avaliacoesParesEnviadas: number;
        totalAvaliacoesPares: number;
    }[];
}

export interface LiberacaoAvaliacoesRequestDTO {
    autoavaliacaoAberta: boolean;
    avaliacaoParesAberta: boolean;
}

export function extrairMensagemErro(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
        }

        const data: unknown = error.response.data;
        if (data && typeof data === 'object') {
            const body = data as Record<string, unknown>;
            if (typeof body.erro === 'string' && body.erro.trim()) return body.erro;
            if (typeof body.message === 'string' && body.message.trim()) return body.message;
            if (typeof body.error === 'string' && body.error.trim()) return body.error;

            for (const [key, value] of Object.entries(body)) {
                if (!['timestamp', 'status', 'error', 'message', 'path'].includes(key)
                    && typeof value === 'string' && value.trim()) {
                    return value;
                }
            }
        }
    }

    return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.';
}

async function executar<T>(
    operacao: () => Promise<{ data: T }>
): Promise<T> {
    try {
        const response = await operacao();
        return response.data;
    } catch (error) {
        if (axios.isAxiosError(error)) {
            throw new AutoavaliacaoApiError(
                extrairMensagemErro(error),
                error.response?.status,
                error.response?.data
            );
        }

        throw error;
    }
}

export const autoavaliacaoService = {
    consultarProgresso(sessaoId: string): Promise<ProgressoAvaliacaoSessaoResponseDTO> {
        return executar(() => api.get<ProgressoAvaliacaoSessaoResponseDTO>(
            `/api/sessoes/${sessaoId}/avaliacoes/progresso`,
        ));
    },

    atualizarLiberacao(
        sessaoId: string,
        dados: LiberacaoAvaliacoesRequestDTO,
    ): Promise<ProgressoAvaliacaoSessaoResponseDTO> {
        return executar(() => api.put<ProgressoAvaliacaoSessaoResponseDTO>(
            `/api/sessoes/${sessaoId}/avaliacoes/liberacao`,
            dados,
        ));
    },

    consultarMinhasAvaliacoes(sessaoId: string): Promise<MinhasAvaliacoesResponseDTO> {
        return executar(() => api.get<MinhasAvaliacoesResponseDTO>(
            `/api/sessoes/${sessaoId}/avaliacoes/minhas`,
        ));
    },

    enviarAutoavaliacao(
        sessaoId: string,
        dados: AutoavaliacaoRequestDTO,
    ): Promise<AvaliacaoParResponseDTO> {
        return executar(() => api.put<AvaliacaoParResponseDTO>(
            `/api/sessoes/${sessaoId}/avaliacoes/autoavaliacao`,
            dados,
        ));
    },

    enviarAvaliacaoPares(
        sessaoId: string,
        dados: AvaliacaoParesLoteRequestDTO,
    ): Promise<AvaliacaoParResponseDTO[]> {
        return executar(() => api.put<AvaliacaoParResponseDTO[]>(
            `/api/sessoes/${sessaoId}/avaliacoes/pares`,
            dados,
        ));
    },
};
