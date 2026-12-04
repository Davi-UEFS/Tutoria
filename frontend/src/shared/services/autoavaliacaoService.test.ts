import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import {
    AutoavaliacaoApiError,
    autoavaliacaoService,
    extrairMensagemErro,
} from './autoavaliacaoService';

function criarAxiosError(data?: unknown, status = 400, semResposta = false): AxiosError {
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
    return new AxiosError(
        'Erro axios',
        'ERR_BAD_REQUEST',
        config,
        {},
        semResposta
            ? undefined
            : { data, status, statusText: 'Error', headers: {}, config },
    );
}

describe('autoavaliacaoService', () => {
    describe('extrairMensagemErro', () => {
        it('retorna mensagem de conexão quando não há resposta do servidor', () => {
            expect(extrairMensagemErro(criarAxiosError(undefined, 0, true))).toBe(
                'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
            );
        });

        it('prioriza erro > message > error > campo customizado de validação', () => {
            expect(extrairMensagemErro(criarAxiosError({ erro: 'Prazo encerrado', message: 'Outro' }))).toBe(
                'Prazo encerrado',
            );
            expect(extrairMensagemErro(criarAxiosError({ message: 'Mensagem padrão', error: 'Bad Request' }))).toBe(
                'Mensagem padrão',
            );
            expect(extrairMensagemErro(criarAxiosError({ error: 'Forbidden' }))).toBe('Forbidden');
            expect(
                extrairMensagemErro(
                    criarAxiosError({ status: 400, path: '/api', nota: 'Nota deve estar entre 0 e 10' }),
                ),
            ).toBe('Nota deve estar entre 0 e 10');
        });

        it('usa mensagem do Error ou fallback para valores desconhecidos', () => {
            expect(extrairMensagemErro(new Error('Falha local'))).toBe('Falha local');
            expect(extrairMensagemErro('desconhecido')).toBe('Ocorreu um erro inesperado.');
        });
    });

    it('consultarMinhasAvaliacoes consulta GET /api/sessoes/:id/avaliacoes/minhas', async () => {
        const dto = {
            autoavaliacaoLiberada: true,
            avaliacaoParesLiberada: false,
            autoavaliacaoEditavel: true,
            paresEditavel: false,
            autoavaliacao: null,
            avaliacoesColegas: [],
            colegasPendentes: ['c1'],
            colegas: [],
        };

        server.use(
            http.get(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/minhas`, () =>
                HttpResponse.json(dto),
            ),
        );

        await expect(autoavaliacaoService.consultarMinhasAvaliacoes('s1')).resolves.toEqual(dto);
    });

    it('consulta o progresso de autoavaliações e avaliações por pares da sessão', async () => {
        const progresso = {
            autoavaliacaoHabilitada: true,
            autoavaliacaoAberta: false,
            avaliacaoParesHabilitada: true,
            avaliacaoParesAberta: true,
            alunos: [{
                alunoId: 'a1',
                autoavaliacaoEnviada: true,
                avaliacoesParesEnviadas: 1,
                totalAvaliacoesPares: 2,
            }],
        };

        server.use(
            http.get(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/progresso`, () =>
                HttpResponse.json(progresso),
            ),
        );

        await expect(autoavaliacaoService.consultarProgresso('s1')).resolves.toEqual(progresso);
    });

    it('atualiza a liberação das avaliações da sessão', async () => {
        let bodyRecebido: unknown = null;
        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/liberacao`, async ({ request }) => {
                bodyRecebido = await request.json();
                return HttpResponse.json({
                    autoavaliacaoHabilitada: true,
                    autoavaliacaoAberta: true,
                    avaliacaoParesHabilitada: false,
                    avaliacaoParesAberta: false,
                    alunos: [],
                });
            }),
        );

        await autoavaliacaoService.atualizarLiberacao('s1', {
            autoavaliacaoAberta: true,
            avaliacaoParesAberta: false,
        });

        expect(bodyRecebido).toEqual({
            autoavaliacaoAberta: true,
            avaliacaoParesAberta: false,
        });
    });

    it('enviarAutoavaliacao envia PUT com nota e justificativa', async () => {
        let bodyRecebido: unknown = null;

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/autoavaliacao`, async ({ request }) => {
                bodyRecebido = await request.json();
                return HttpResponse.json({ id: 'av1', nota: 9.5, autoavaliacao: true });
            }),
        );

        const resposta = await autoavaliacaoService.enviarAutoavaliacao('s1', {
            nota: 9.5,
            justificativa: 'Participei ativamente.',
        });

        expect(bodyRecebido).toEqual({ nota: 9.5, justificativa: 'Participei ativamente.' });
        expect(resposta.id).toBe('av1');
    });

    it('enviarAvaliacaoPares envia lote de avaliações via PUT', async () => {
        let bodyRecebido: unknown = null;

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/pares`, async ({ request }) => {
                bodyRecebido = await request.json();
                return HttpResponse.json([{ id: 'av2', avaliadoId: 'a2', nota: 8 }]);
            }),
        );

        const payload = { avaliacoes: [{ avaliadoId: 'a2', nota: 8, justificativa: 'Ótimo trabalho' }] };
        const resposta = await autoavaliacaoService.enviarAvaliacaoPares('s1', payload);

        expect(bodyRecebido).toEqual(payload);
        expect(resposta).toHaveLength(1);
    });

    it('encapsula falhas Axios em AutoavaliacaoApiError com status e data', async () => {
        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/autoavaliacao`, () =>
                HttpResponse.json({ erro: 'Autoavaliação desabilitada nesta sessão.' }, { status: 422 }),
            ),
        );

        try {
            await autoavaliacaoService.enviarAutoavaliacao('s1', { nota: 8 });
            expect.unreachable('Deveria ter lançado AutoavaliacaoApiError');
        } catch (err) {
            expect(err).toBeInstanceOf(AutoavaliacaoApiError);
            const apiError = err as AutoavaliacaoApiError;
            expect(apiError.name).toBe('AutoavaliacaoApiError');
            expect(apiError.message).toBe('Autoavaliação desabilitada nesta sessão.');
            expect(apiError.status).toBe(422);
            expect(apiError.data).toEqual({ erro: 'Autoavaliação desabilitada nesta sessão.' });
        }
    });
});
