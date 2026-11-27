
import { api } from "./api";
import axios from "axios";

// Alinhado com SessaoResponseDTO.java
export interface Sessao {
    modeloAvaliacao?: 'RUBRICAS' | 'DIRETA' | null;
    id: string;
    problemaId: string;
    nomeTurma?: string;
    dataPlanejada: string;
    status: string;
    autoavaliacao: boolean;
    avaliacaoPares: boolean;
}

// Alinhado com SessaoRequestDTO.java
export interface SessaoRequest {
    modeloAvaliacao?: 'RUBRICAS' | 'DIRETA';
    problema: string;
    dataPlanejada: string;
    status: string;
    autoavaliacao: boolean;
    avaliacaoPares: boolean;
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

// Resposta paginada do Spring Data
export interface Pagina<T> {
    content: T[];
    pageable: {
        pageNumber: number;
        pageSize: number;
        [key: string]: unknown;
    };
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
    first: boolean;
    last: boolean;
    empty: boolean;
}

export interface NotaSessaoResponse {
    nota: number | null;
}

function extrairMensagemErro(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return "Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.";
        }

        const dadosErro: unknown = error.response.data;

        if (dadosErro && typeof dadosErro === "object") {
            const dados = dadosErro as Record<string, unknown>;

            if (
                typeof dados.erro === "string" &&
                dados.erro.trim() !== ""
            ) {
                return dados.erro;
            }

            const chavesReservadas = [
                "timestamp",
                "status",
                "error",
                "message",
                "path",
            ];

            for (const chave of Object.keys(dados)) {
                if (!chavesReservadas.includes(chave)) {
                    const valor = dados[chave];

                    if (
                        typeof valor === "string" &&
                        valor.trim() !== ""
                    ) {
                        return valor;
                    }
                }
            }

            if (
                typeof dados.message === "string" &&
                dados.message.trim() !== ""
            ) {
                return dados.message;
            }

            if (
                typeof dados.error === "string" &&
                dados.error.trim() !== ""
            ) {
                return dados.error;
            }
        }
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Ocorreu um erro inesperado.";
}

export async function obterNotaDaSessao(
    sessaoId: string
): Promise<NotaSessaoResponse> {
    const response = await api.get(`/api/sessoes/${sessaoId}/nota`);
    return response.data;
}

// Listar sessões de um problema
export async function listarSessoesPorProblema(
    problemaId: string,
    page?: number,
    size?: number,
): Promise<Pagina<Sessao>> {
    try {
        const response = await api.get<Pagina<Sessao>>(
            `/api/problemas/${problemaId}/sessoes`,
            {
                params: {
                    ...(page !== undefined && { page }),
                    ...(size !== undefined && { size }),
                    sort: "dataPlanejada,desc",
                },
            }
        );

        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function listarTodasSessoesPorProblema(
    problemaId: string,
): Promise<Sessao[]> {
    const primeiraPagina = await listarSessoesPorProblema(problemaId, 0, 100);
    const sessoes = [...primeiraPagina.content];

    for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina += 1) {
        const resultado = await listarSessoesPorProblema(problemaId, pagina, 100);
        sessoes.push(...resultado.content);
    }

    return sessoes;
}

export async function listarTodasSessoesPorTurma(
    turmaId: string,
): Promise<Sessao[]> {
    const primeiraPagina = await listarSessoesPorTurma(turmaId, 0, 100);
    const sessoes = [...primeiraPagina.content];

    for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina++) {
        const resultado = await listarSessoesPorTurma(turmaId, pagina, 100);
        sessoes.push(...resultado.content);
    }

    return sessoes;
}

export async function listarHistoricoSessoesPorTurma(
    turmaId: string,
    dataAntesDe: string,
    page = 0,
    size = 20
): Promise<Pagina<Sessao>> {
    try {
        const response = await api.get<Pagina<Sessao>>(
            `/api/turmas/${turmaId}/sessoes/historico`,
            {
                params: {
                    dataAntesDe,
                    page,
                    size,
                    sort: "dataPlanejada,desc",
                },
            }
        );

        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

// Criar sessão
export async function criarSessao(
    dados: SessaoRequest
): Promise<Sessao> {
    try {
        const response = await api.post<Sessao>(
            "/api/sessoes",
            dados
        );

        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

// Atualizar sessão: o ID deve estar no corpo da requisição
export async function atualizarSessao(
    dados: SessaoAtualizarRequest
): Promise<Sessao> {
    try {
        const response = await api.put<Sessao>(
            "/api/sessoes",
            dados
        );

        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

// Arquivar sessão
export async function arquivarSessao(
    id: string
): Promise<void> {
    try {
        await api.patch(`/api/sessoes/${id}/arquivar`, {}, {
            headers: {
                "Content-Type": "application/json",
            }
        });
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

// Buscar uma sessão específica
export async function buscarSessao(
    id: string
): Promise<Sessao> {
    try {
        const response = await api.get<Sessao>(
            `/api/sessoes/${id}`
        );

        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}

export async function listarSessoesPorTurma(
    turmaId: string,
    page = 0,
    size = 20,
    status?: string
): Promise<Pagina<Sessao>> {
    try {
        const response = await api.get<Pagina<Sessao>>(`/api/turmas/${turmaId}/sessoes`, {
            params: {
                page,
                size,
                sort: "dataPlanejada,desc",
                ...(status && { status }),
            }
        });
        return response.data;
    } catch (error) {
        throw new Error(extrairMensagemErro(error));
    }
}
