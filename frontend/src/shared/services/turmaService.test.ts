import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { TurmaApiError, turmaService, type CriarTurmaPayload } from './turmaService';

const payloadBase: CriarTurmaPayload = {
    nome: 'Turma A',
    nomeDisciplina: 'EXA854',
    dataInicioPeriodo: '2026-03-01',
    dataFimPeriodo: '2026-07-01',
    cargaHoraria: 60,
    pesoTutor: 60,
    pesoAutovaliacao: 20,
    pesoAvaliacaoPares: 20,
    bonusPapelMaximo: 1,
    autoavaliacao: true,
    avaliacaoPares: true,
};

describe('turmaService', () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem('@token', 'jwt-tutor');
    });

    afterEach(() => {
        localStorage.clear();
    });

    it('listarMinhasTurmas envia query params incluirInativas, page, size e sort', async () => {
        let query = '';
        let authHeader: string | null = null;

        server.use(
            http.get(`${API_BASE_URL}/api/turmas/minhas-turmas`, ({ request }) => {
                query = new URL(request.url).searchParams.toString();
                authHeader = request.headers.get('authorization');
                return HttpResponse.json({
                    content: [],
                    pageable: { pageNumber: 2, pageSize: 5 },
                    totalElements: 0,
                    totalPages: 0,
                    number: 2,
                    size: 5,
                    first: false,
                    last: true,
                    empty: true,
                });
            }),
        );

        await turmaService.listarMinhasTurmas(true, 2, 5);

        expect(query).toBe('incluirInativas=true&page=2&size=5&sort=criacao%2Cdesc');
        expect(authHeader).toBe('Bearer jwt-tutor');
    });

    it('executa criarTurma, buscarPorId, buscarConfiguracaoAvaliacao, atualizarTurma e arquivarTurma', async () => {
        const dto = { id: 't1', nome: 'Turma A', ativa: true };

        server.use(
            http.post(`${API_BASE_URL}/api/turmas`, () => HttpResponse.json(dto, { status: 201 })),
            http.get(`${API_BASE_URL}/api/turmas/t1`, () => HttpResponse.json(dto)),
            http.get(`${API_BASE_URL}/api/turmas/t1/configuracao-avaliacao`, () =>
                HttpResponse.json([{ criterioModeloId: 'c1', nome: 'Assiduidade', descricao: '', peso: 100, rubricas: [] }]),
            ),
            http.put(`${API_BASE_URL}/api/turmas/t1`, () => HttpResponse.json({ ...dto, nome: 'Turma A Editada' })),
            http.delete(`${API_BASE_URL}/api/turmas/t1`, () => new HttpResponse(null, { status: 204 })),
        );

        await expect(turmaService.criarTurma(payloadBase)).resolves.toEqual(dto);
        await expect(turmaService.buscarPorId('t1')).resolves.toEqual(dto);
        await expect(turmaService.buscarConfiguracaoAvaliacao('t1')).resolves.toHaveLength(1);
        await expect(turmaService.atualizarTurma('t1', { ...payloadBase, ativa: true })).resolves.toMatchObject({
            nome: 'Turma A Editada',
        });
        await expect(turmaService.arquivarTurma('t1')).resolves.toBeUndefined();
    });

    it('lança TurmaApiError populando fieldErrors em respostas de validação DTO', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/turmas`, () =>
                HttpResponse.json(
                    {
                        status: 400,
                        nome: 'O nome da turma é obrigatório.',
                        cargaHoraria: 'Carga horária deve ser positiva.',
                    },
                    { status: 400 },
                ),
            ),
        );

        try {
            await turmaService.criarTurma(payloadBase);
            expect.unreachable('Deveria ter lançado TurmaApiError');
        } catch (error) {
            expect(error).toBeInstanceOf(TurmaApiError);
            const turmaError = error as TurmaApiError;
            expect(turmaError.name).toBe('TurmaApiError');
            expect(turmaError.message).toBe('O nome da turma é obrigatório.');
            expect(turmaError.fieldErrors).toEqual({
                nome: 'O nome da turma é obrigatório.',
                cargaHoraria: 'Carga horária deve ser positiva.',
            });
        }
    });

    it('prioriza campo erro do GlobalExceptionHandler em TurmaApiError', async () => {
        server.use(
            http.delete(`${API_BASE_URL}/api/turmas/t1`, () =>
                HttpResponse.json({ erro: 'Turma possui sessão em andamento.' }, { status: 409 }),
            ),
        );

        await expect(turmaService.arquivarTurma('t1')).rejects.toMatchObject({
            name: 'TurmaApiError',
            message: 'Turma possui sessão em andamento.',
        });
    });
});
