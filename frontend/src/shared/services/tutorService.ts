import { api } from './api';
import axios from "axios";

export interface Tutor {
    id: string;
    nome: string;
    email: string;
    matricula: string;
    ativo: boolean;
    fotoPerfilUrl?: string;
}

export interface NovoTutor {
    matricula: string;
    nome: string;
    email: string;
}

export interface Pagina<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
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

export async function listarTutores(
    nome?: string,
    page = 0,
    size = 10,
): Promise<Pagina<Tutor>> {
    try {
        const resposta = await api.get<Pagina<Tutor>>(
            '/api/usuarios/tutores',
            {
                params: {
                    nome: nome?.trim() || undefined,
                    page,
                    size,
                },
            },
        );

        return resposta.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function cadastrarTutor(dados: NovoTutor): Promise<Tutor> {
    try {
        const resposta = await api.post<Tutor>('/api/usuarios/tutores', dados);
        return resposta.data

    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function excluirTutor(id: string): Promise<void> {
    try {
        await api.delete(`/api/usuarios/${id}`);
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}


export async function editarTutor(
    id: string,
    dados: NovoTutor,
): Promise<void> {
    const formulario = new FormData();
    formulario.append('nome', dados.nome.trim());
    formulario.append('email', dados.email.trim());
    formulario.append('matricula', dados.matricula.trim());

    try {
        await api.put(`/api/usuarios/${id}`, formulario);
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}