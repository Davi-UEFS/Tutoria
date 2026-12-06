import axios from 'axios';
import { api } from './api';

export interface OpcoesRelatorio {
    incluirPresenca: boolean;
    incluirDetalhes: boolean;
    incluirCargos: boolean;
}

export type FormatoRelatorio = 'xlsx' | 'pdf';

export type EscopoRelatorio = 'turma' | 'problema' | 'sessao';

export interface ParametrosGeracaoRelatorio extends OpcoesRelatorio{
    formato: FormatoRelatorio;
    escopo: EscopoRelatorio;
    problemaId?: string;
    sessaoId?: string;
}

const TIPOS_ARQUIVO = {
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
} as const;

function montarEndpointRelatorio(
    turmaId: string,
    { formato, escopo, problemaId, sessaoId }: ParametrosGeracaoRelatorio,
): string {
    const turma = encodeURIComponent(turmaId);
    const tipoArquivo = formato === 'xlsx' ? 'excel' : 'pdf';

    if (escopo === 'turma') {
        return `/api/relatorios/turmas/${turma}/${tipoArquivo}`;
    }

    if (escopo === 'sessao') {
        if (!sessaoId) {
            throw new Error('Selecione uma sessão para gerar o relatório.');
        }

        return `/api/relatorios/turmas/${turma}/sessoes/${encodeURIComponent(sessaoId)}/${tipoArquivo}`;
    }

    if (!problemaId) {
        throw new Error('Selecione um problema para gerar o relatório.');
    }

    const problema = encodeURIComponent(problemaId);

    return `/api/relatorios/turmas/${turma}/problemas/${problema}/${tipoArquivo}`;
}

async function extrairMensagemErro(error: unknown): Promise<string> {
    if (axios.isAxiosError(error)) {
        let dados: unknown = error.response?.data;

        // Com responseType "blob", até o JSON de erro chega como Blob.
        if (dados instanceof Blob) {
            try {
                dados = JSON.parse(await dados.text());
            } catch {
                dados = null;
            }
        }

        if (dados && typeof dados === 'object') {
            const resposta = dados as Record<string, unknown>;

            for (const campo of ['erro', 'message', 'detail']) {
                const mensagem = resposta[campo];

                if (typeof mensagem === 'string' && mensagem.trim()) {
                    return mensagem;
                }
            }
        }

        if (error.response?.status === 403) {
            return 'Você não tem permissão para gerar este relatório.';
        }

        if (error.response?.status === 404) {
            return 'O serviço de relatório, a turma, o problema ou a sessão não foi encontrado.';
        }

        if (!error.response) {
            return 'Não foi possível conectar ao servidor.';
        }

        return 'Não foi possível gerar o relatório. Tente novamente.';
    }

    return error instanceof Error
        ? error.message
        : 'Não foi possível gerar o relatório.';
}

export const relatorioService = {
    async gerar(
        turmaId: string,
        parametros: ParametrosGeracaoRelatorio,
    ): Promise<Blob | null> {
        try {
            const tipoEsperado = TIPOS_ARQUIVO[parametros.formato];

            const response = await api.get<Blob>(
                montarEndpointRelatorio(turmaId, parametros),
                {
                    params: {
                        incluirPresenca: parametros.incluirPresenca,
                        incluirDetalhes: parametros.incluirDetalhes,
                        incluirCargos: parametros.incluirCargos,
                    },
                    responseType: 'blob',
                    headers: {
                        Accept: tipoEsperado,
                    },
                },
            );

            if (response.status === 204) {
                return null;
            }

            const arquivo = response.data;
            const tipoRecebido = arquivo.type.split(';')[0].toLowerCase();

            if (!arquivo.size || tipoRecebido !== tipoEsperado) {
                throw new Error(
                    'O servidor não retornou um arquivo no formato solicitado.',
                );
            }

            return arquivo;
        } catch (error) {
            throw new Error(await extrairMensagemErro(error));
        }
    },
};