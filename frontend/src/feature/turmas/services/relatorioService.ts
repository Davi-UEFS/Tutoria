import axios from 'axios';
import { api } from '../../../shared/services/api';

export interface OpcoesRelatorio {
    notasFrequencias: boolean;
    mediasPonderadas: boolean;
    faltas: boolean;
    cargos: boolean;
}

export interface ConfiguracaoRelatorio extends OpcoesRelatorio {
    formato: 'xlsx' | 'pdf';
    escopo: 'sessao' | 'problema';
}

const TIPOS_ARQUIVO = {
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
} as const;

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
            return 'O serviço de relatório ou a turma não foi encontrado.';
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
        configuracao: ConfiguracaoRelatorio,
    ): Promise<Blob | null> {
        try {
            const tipoEsperado = TIPOS_ARQUIVO[configuracao.formato];

            const response = await api.get<Blob>(
                `/api/turmas/${encodeURIComponent(turmaId)}/relatorio`,
                {
                    params: configuracao,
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