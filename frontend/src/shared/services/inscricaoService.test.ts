import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { inscricaoService } from './inscricaoService';

describe('inscricaoService', () => {
    it('pagina e deduplica inscrições e consulta o estado da turma quando a API não o informa', async () => {
        const consultasEstado: string[] = [];
        server.use(
            http.get(`${API_BASE_URL}/api/turmas/:turmaId`, ({ params }) => {
                consultasEstado.push(String(params.turmaId));
                return HttpResponse.json({ id: params.turmaId, ativa: false });
            }),
            http.get(`${API_BASE_URL}/api/me/turmas`, ({ request }) => {
                const url = new URL(request.url);
                const ativa = url.searchParams.get('ativa') === 'true';
                const page = Number(url.searchParams.get('page'));

                if (ativa && page === 0) {
                    return HttpResponse.json({
                        content: [
                            { aluno_id: 'a1', turma_id: 't1', tutorNome: 'T1', nomeTurma: 'Turma 1 Ativa', nomeDisciplina: 'D1', dataIngresso: '2026-01-01', ativa: true, turmaAtiva: true },
                        ],
                        totalPages: 2,
                        totalElements: 2,
                        number: 0,
                        size: 100,
                    });
                }
                if (ativa && page === 1) {
                    return HttpResponse.json({
                        content: [
                            { aluno_id: 'a1', turma_id: 't2', tutorNome: 'T2', nomeTurma: 'Turma 2', nomeDisciplina: 'D2', dataIngresso: '2026-01-02', ativa: true },
                        ],
                        totalPages: 2,
                        totalElements: 2,
                        number: 1,
                        size: 100,
                    });
                }

                // Inativas contém t1 duplicada + t3
                return HttpResponse.json({
                    content: [
                        { aluno_id: 'a1', turma_id: 't1', tutorNome: 'T1', nomeTurma: 'Turma 1 Antiga', nomeDisciplina: 'D1', dataIngresso: '2025-01-01', ativa: false },
                        { aluno_id: 'a1', turma_id: 't3', tutorNome: 'T3', nomeTurma: 'Turma 3', nomeDisciplina: 'D3', dataIngresso: '2025-08-01', ativa: false },
                    ],
                    totalPages: 1,
                    totalElements: 2,
                    number: 0,
                    size: 100,
                });
            }),
        );

        const turmas = await inscricaoService.listarMinhasTurmas();

        expect(turmas.map((t) => ({ id: t.turma_id, nome: t.nomeTurma, ativa: t.ativa }))).toEqual([
            { id: 't1', nome: 'Turma 1 Ativa', ativa: true },
            { id: 't2', nome: 'Turma 2', ativa: true },
            { id: 't3', nome: 'Turma 3', ativa: false },
        ]);
        expect(turmas[0].turmaAtiva).toBe(true);
        expect(turmas[1].turmaAtiva).toBe(false);
        expect(consultasEstado).toEqual(['t2']);
    });

    it('entrarEmTurma envia codigoConvite via POST', async () => {
        let body: unknown = null;
        server.use(
            http.post(`${API_BASE_URL}/api/turmas/inscricao`, async ({ request }) => {
                body = await request.json();
                return HttpResponse.json({ turma_id: 't9', nomeTurma: 'Nova', ativa: true }, { status: 201 });
            }),
        );

        const res = await inscricaoService.entrarEmTurma('XYZ789');
        expect(body).toEqual({ codigoConvite: 'XYZ789' });
        expect(res.turma_id).toBe('t9');
    });

    it('listarAlunosDaTurma e listarTodosAlunosDaTurma repassam paginação e acumulam páginas', async () => {
        const chamadas: string[] = [];

        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/alunos`, ({ request }) => {
                const url = new URL(request.url);
                chamadas.push(url.searchParams.toString());
                const page = Number(url.searchParams.get('page'));

                return HttpResponse.json({
                    content: [
                        {
                            id: `a-${page}`,
                            nome: `Aluno ${page}`,
                            matricula: `00${page}`,
                            fotoPerfilUrl: null,
                            inscricaoAtiva: true,
                        },
                    ],
                    totalPages: 2,
                    totalElements: 2,
                    number: page,
                    size: Number(url.searchParams.get('size')),
                });
            }),
        );

        const todos = await inscricaoService.listarTodosAlunosDaTurma('t1');

        expect(todos.map((a) => a.id)).toEqual(['a-0', 'a-1']);
        expect(chamadas).toEqual([
            'page=0&size=100&incluirHistorico=false',
            'page=1&size=100&incluirHistorico=false',
        ]);
    });

    it('sairDaTurma e expulsarAluno chamam os respectivos endpoints DELETE', async () => {
        const chamadas: string[] = [];

        server.use(
            http.delete(`${API_BASE_URL}/api/turmas/t1/inscricao`, () => {
                chamadas.push('sair');
                return new HttpResponse(null, { status: 204 });
            }),
            http.delete(`${API_BASE_URL}/api/turmas/t1/alunos/a2`, () => {
                chamadas.push('expulsar');
                return new HttpResponse(null, { status: 204 });
            }),
        );

        await inscricaoService.sairDaTurma('t1');
        await inscricaoService.expulsarAluno('t1', 'a2');

        expect(chamadas).toEqual(['sair', 'expulsar']);
    });
});
