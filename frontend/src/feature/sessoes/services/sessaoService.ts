import { api } from '../../../shared/services/api';
import axios from "axios";



// Alinhado com SessaoResponseDTO.java
export interface Sessao {
    id: string;
    problemaId: string;
    dataPlanejada: string;
    status: string;
    autoavaliacao: boolean;
    avaliacaoPares: boolean;
    observacaoGeral?: string;
}

// Alinhado com SessaoRequestDTO.java
export interface SessaoRequest {
    problema: string;
    dataPlanejada: string;
    status: string;
    autoavaliacao: boolean;
    avaliacaoPares: boolean;
    observacaoGeral?: string;
}

// Alinhado com SessaoAtualizarDTO.java
export interface SessaoAtualizarRequest extends SessaoRequest {
    sessao: string;
}

export interface Problema {
    id: string;
    titulo: string;
    dataInicio: string;
    dataFim: string;
}

function extrairMensagemErro(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) return 'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.';
        const dadosErro = error.response.data;
        if (dadosErro && typeof dadosErro == 'object') {
            if (typeof dadosErro.erro === 'string' && dadosErro.erro.trim() !== '') return dadosErro.erro;
        }
        const chavesReservadas = ['timestamp', 'status', 'error', 'message', 'path'];
        for (const chave of Object.keys(dadosErro)) {
            if (!chavesReservadas.includes(chave)) {
                const valor = dadosErro[chave];
                if (typeof valor === 'string' && valor.trim() !== '') return valor;
            }
        }
        if (typeof dadosErro.message === 'string' && dadosErro.message.trim() !== '') return dadosErro.message;
        if (typeof dadosErro.error === 'string' && dadosErro.error.trim() !== '') return dadosErro.error;
    }
    if (error instanceof Error) return error.message;
    return 'Ocorreu um erro inesperado.';
}

// ENDPOINTS PREPARADOS

export async function listarSessoesPorProblema(problemaId: string): Promise<Sessao[]> {
    try {
        const response = await api.get<Sessao[]>(`/api/sessoes/problema/${problemaId}`);
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function criarSessao(dados: SessaoRequest): Promise<Sessao> {
    try {
        const response = await api.post<Sessao>('/api/sessoes', dados);
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function atualizarSessao(id: string, dados: SessaoAtualizarRequest): Promise<Sessao> {
    try {
        const response = await api.put<Sessao>(`/api/sessoes/${id}`, dados);
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function excluirSessao(id: string): Promise<void> {
    try {
        await api.delete(`/api/sessoes/${id}`);
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}