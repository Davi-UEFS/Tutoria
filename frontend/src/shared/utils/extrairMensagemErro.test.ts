import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { extrairMensagemErro } from './extrairMensagemErro';

function criarAxiosError(
    data: unknown,
    options: { status?: number; message?: string; semResposta?: boolean } = {},
): AxiosError {
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    const response = options.semResposta
        ? undefined
        : {
              data,
              status: options.status ?? 400,
              statusText: 'Bad Request',
              headers: {},
              config,
          };

    return new AxiosError(
        options.message ?? 'Request failed',
        'ERR_BAD_REQUEST',
        config,
        {},
        response,
    );
}

describe('extrairMensagemErro', () => {
    it('retorna mensagem amigável de rede quando AxiosError não tem response', () => {
        const erro = criarAxiosError(undefined, { semResposta: true });

        expect(extrairMensagemErro(erro)).toBe(
            'Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.',
        );
    });

    it('retorna response.data diretamente quando é uma string não vazia', () => {
        const erro = criarAxiosError('Credenciais inválidas');

        expect(extrairMensagemErro(erro)).toBe('Credenciais inválidas');
    });

    it('ignora response.data string em branco e usa error.message', () => {
        const erro = criarAxiosError('   ', { message: 'Falha HTTP 400' });

        expect(extrairMensagemErro(erro)).toBe('Falha HTTP 400');
    });

    it('prioriza o campo "erro" do GlobalExceptionHandler sobre demais campos', () => {
        const erro = criarAxiosError({
            erro: 'Turma já cadastrada.',
            nome: 'Nome obrigatório',
            message: 'Bad Request',
            error: 'Conflict',
        });

        expect(extrairMensagemErro(erro)).toBe('Turma já cadastrada.');
    });

    it('extrai a primeira mensagem de validação de campo ignorando chaves reservadas', () => {
        const erro = criarAxiosError({
            timestamp: '2026-06-01T10:00:00Z',
            status: 400,
            error: 'Bad Request',
            message: 'Validation failed',
            path: '/api/turmas',
            email: 'Informe um e-mail válido.',
            nome: 'Nome é obrigatório.',
        });

        expect(extrairMensagemErro(erro)).toBe('Informe um e-mail válido.');
    });

    it('ignora campos de validação não string ou em branco e usa fallback "message"', () => {
        const erro = criarAxiosError({
            status: 400,
            detalhes: ['a', 'b'],
            campoVazio: '   ',
            message: 'Erro padrão Spring.',
            error: 'Bad Request',
        });

        expect(extrairMensagemErro(erro)).toBe('Erro padrão Spring.');
    });

    it('usa o campo "error" quando não há "erro", campos de validação ou "message"', () => {
        const erro = criarAxiosError({
            status: 403,
            error: 'Forbidden',
        });

        expect(extrairMensagemErro(erro)).toBe('Forbidden');
    });

    it('usa error.message quando response.data não contém mensagens úteis', () => {
        const erro = criarAxiosError({}, { message: 'Erro de transporte' });

        expect(extrairMensagemErro(erro)).toBe('Erro de transporte');
    });

    it('retorna error.message para instância padrão de Error', () => {
        expect(extrairMensagemErro(new Error('Algo deu errado'))).toBe('Algo deu errado');
    });

    it('retorna o fallback padrão ou customizado para erros desconhecidos ou sem mensagem', () => {
        expect(extrairMensagemErro(null)).toBe('Ocorreu um erro inesperado.');
        expect(extrairMensagemErro(undefined)).toBe('Ocorreu um erro inesperado.');
        expect(extrairMensagemErro(new Error(''))).toBe('Ocorreu um erro inesperado.');
        expect(extrairMensagemErro({ qualquer: 123 }, 'Falha ao salvar.')).toBe('Falha ao salvar.');
    });
});
