import { api } from '../../../shared/services/api';
import axios from "axios";

export interface Sessao {
    id: string;
    problemaId: string;
    status: string;
    observacaoGeral: string;
    data: string;
}

export interface Problema {
    id: string;
    titulo: string;
    dataInicio: string;
    dataFim: string;
}

// Função Auxiliar para tratamento de erro retornado pela API
function extrairMensagemErro(error: unknown): string {
    if (axios.isAxiosError(error)) {

        if (!error.response) {
            // Falha de rede/conexão (sem resposta do servidor)
            return 'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.';
        }

        const dadosErro = error.response.data;

        if (dadosErro && typeof dadosErro == 'object') {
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

export async function criarSessao(problemaId: string, sessao: Omit<Sessao, 'id'>): Promise<Sessao> {
    try {
        //const response = await api.post<Problema>(`/api/turmas/${turmaId}/problemas`, problema);
        //return response.data;

        const novaSessao: Sessao = {
            id: Math.random().toString(36).substring(2, 9),
            problemaId: problemaId || "mock-prob-id",
            status: sessao.status || "Andamento",
            observacaoGeral: sessao.observacaoGeral || "",
            data: sessao.data || new Date().toISOString()
        };
        return new Promise((resolve) => setTimeout(() => resolve(novaSessao), 500));
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}