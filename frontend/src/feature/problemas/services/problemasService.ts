import { api } from '../../../shared/services/api';
import axios from "axios";

export interface Problema {
    id: string;
    titulo: string;
    dataInicio: string;
    dataFim: string;
}

// Função Auxiliar para tratamento de erro retornado pela API
function extrairMensagemErro(error: unknown): string {
    if (axios.isAxiosError(error)) {

        if(!error.response){
            // Falha de rede/conexão (sem resposta do servidor)
            return 'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.';
        }

        const dadosErro = error.response.data;

        if (dadosErro && typeof dadosErro == 'object'){
            // 1. Regra de Negócio (409) ou Not Found (404) do GlobalExceptionHandler
            if (typeof dadosErro.erro === 'string' && dadosErro.erro.trim() !== '') {
                return dadosErro.erro;
            }
        }

        // 2. Erros de validação do DTO (HTTP 400): busca mensagem específica dos campos
        const chavesReservadas = ['timestamp', 'status', 'error', 'message', 'path'];
        for (const chave of Object.keys(dadosErro)) {
            if (!chavesReservadas.includes(chave)) {
                const valor = dadosErro[chave];
                if (typeof valor === 'string' && valor.trim() !== '') {
                    return valor;
                }
            }
        }

        // 3. Fallback: Erro padrão do Spring Boot/Security ({ "message": "..." } ou { "error": "..." })
        if (typeof dadosErro.message === 'string' && dadosErro.message.trim() !== '') {
            return dadosErro.message;
        }
        if (typeof dadosErro.error === 'string' && dadosErro.error.trim() !== '') {
            return dadosErro.error;
        }
    }

    // Fallback para erros genéricos do JS
    if (error instanceof Error) {
        return error.message;
    }

    return 'Ocorreu um erro inesperado.';
}

export async function excluirProblema(id: string): Promise<void> {
    try {
        await api.delete(`/api/problemas/${id}`);
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function buscarProblemasPorTurma(turmaId: string): Promise<Problema[]> {
    try {
        const response = await api.get<Problema[]>(`/api/turmas/${turmaId}/problemas`);
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function buscarProblemaPorId(id: string): Promise<Problema> {
    try {
        const response = await api.get<Problema>(`/api/problemas/${id}`);
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function criarProblema(turmaId: string, problema: Omit<Problema, 'id'>): Promise<Problema> {
    try {
        const response = await api.post<Problema>(`/api/turmas/${turmaId}/problemas`, problema);
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function atualizarProblema(id: string, problema: Omit<Problema, 'id'>): Promise<Problema> {
    try {
        const response = await api.put<Problema>(`/api/problemas/${id}`, problema);
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}