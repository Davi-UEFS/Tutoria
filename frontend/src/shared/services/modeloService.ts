import { api } from './api';
import axios from 'axios';

// Interface do item de rubrica vinculado ao critério
export interface Rubrica {
    p0: string;
    p25: string;
    p50: string;
    p75: string;
    p100: string;
}

// Interface de cada critério do modelo estrutural
export interface Criterio {
    id?: string;
    nome: string;
    pesoPadrao: number;
    descricao: string;
    rubrica?: Rubrica;
}

// Interface principal do Modelo de Avaliação por Disciplina
export interface Modelo {
    id: string;
    nome: string;
    codigoDisciplina: string;
    criterios?: Criterio[];
    quantidadeCriterios?: number;
}

// DTO para cadastro ou actualização de modelo
export interface NovoModelo {
    nome: string;
    codigoDisciplina: string;
    criterios: Criterio[];
}

// Interface genérica para paginação do Spring
export interface Pagina<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    size: number;
    number: number;
}

export interface ModeloEstruturalResponse {
    id: string;
    nome: string;
    codigoDisciplina: string;
}

// Função Auxiliar para tratamento de erro retornado pela API
function extrairMensagemErro(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            // Falha de rede/conexão (sem resposta do servidor)
            return 'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.';
        }

        const dadosErro = error.response.data;

        if (dadosErro && typeof dadosErro === 'object') {
            // Regra de Negócio (409) ou Not Found (404) do GlobalExceptionHandler
            if (typeof dadosErro.erro === 'string' && dadosErro.erro.trim() !== '') {
                return dadosErro.erro;
            }
        }

        // Erros de validação do DTO (HTTP 400)
        const chavesReservadas = ['timestamp', 'status', 'error', 'message', 'path'];
        for (const chave of Object.keys(dadosErro)) {
            if (!chavesReservadas.includes(chave)) {
                const valor = dadosErro[chave];
                if (typeof valor === 'string' && valor.trim() !== '') {
                    return valor;
                }
            }
        }

        // Fallback: Erro padrão do Spring Boot/Security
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

// Lista modelos com suporte a paginação ou busca por termo
export async function listarModelos(
    termo?: string,
    page = 0,
    size = 10,
): Promise<Pagina<Modelo>> {
    try {
        const resposta = await api.get<Pagina<Modelo>>('/api/modelos', {
            params: {
                termo: termo?.trim() || undefined,
                page,
                size,
            },
        });

        return resposta.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export const modeloService = {
    async listarModelos(): Promise<ModeloEstruturalResponse[]> {
        const modelos: ModeloEstruturalResponse[] = [];

        let pagina = 0;
        let totalPaginas = 1;

        do {
            const resposta = await api.get<
                Pagina<ModeloEstruturalResponse>
            >('/api/modelos', {
                params: {
                    page: pagina,
                    size: 100,
                    sort: 'id,asc',
                },
            });

            modelos.push(...resposta.data.content);

            totalPaginas = resposta.data.totalPages;

            pagina++;
        } while (pagina < totalPaginas);

        return modelos;
    },
};

// Busca os detalhes de um modelo por ID para edição
export async function buscarModeloPorId(id: string): Promise<Modelo> {
    try {
        const resposta = await api.get<Modelo>(`/api/modelos/${id}`);
        return resposta.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

// Cadastra um novo modelo imutável de disciplina
export async function cadastrarModelo(dados: NovoModelo): Promise<Modelo> {
    try {
        const resposta = await api.post<Modelo>('/api/modelos', dados);
        return resposta.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

// Actualiza um modelo existente
export async function atualizarModelo(id: string, dados: NovoModelo): Promise<Modelo> {
    try {
        const resposta = await api.put<Modelo>(`/api/modelos/${id}`, dados);
        return resposta.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

// Exclui um modelo cadastrado
export async function excluirModelo(id: string): Promise<void> {
    try {
        await api.delete(`/api/modelos/${id}`);
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}