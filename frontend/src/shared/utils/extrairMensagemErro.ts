import axios from 'axios';

export function extrairMensagemErro(
    error: unknown,
    mensagemFallback = 'Ocorreu um erro inesperado.'
): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return 'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.';
        }

        const dadosErro: unknown = error.response.data;

        if (typeof dadosErro === 'string' && dadosErro.trim() !== '') {
            return dadosErro;
        }

        if (dadosErro && typeof dadosErro === 'object') {
            const dados = dadosErro as Record<string, unknown>;

            // Mensagem principal do GlobalExceptionHandler
            if (typeof dados.erro === 'string' && dados.erro.trim() !== '') {
                return dados.erro;
            }

            // Mensagens de validação dos campos
            const chavesReservadas = [
                'timestamp',
                'status',
                'error',
                'message',
                'path',
            ];

            for (const chave of Object.keys(dados)) {
                if (chavesReservadas.includes(chave)) {
                    continue;
                }

                const valor = dados[chave];

                if (typeof valor === 'string' && valor.trim() !== '') {
                    return valor;
                }
            }

            // Formatos comuns de erro
            if (typeof dados.message === 'string' && dados.message.trim() !== '') {
                return dados.message;
            }

            if (typeof dados.error === 'string' && dados.error.trim() !== '') {
                return dados.error;
            }
        }

        if (error.message) {
            return error.message;
        }
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return mensagemFallback;
}
