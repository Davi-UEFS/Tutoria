import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { desempenhoService } from './desempenhoService';

describe('desempenhoService', () => {
    it('carrega desempenho completo com paginação de sessões, ordenação descendente e validação de integridade', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/me/turmas`, ({ request }) => {
                const ativa = new URL(request.url).searchParams.get('ativa') === 'true';
                return HttpResponse.json({
                    content: ativa
                        ? [
                              {
                                  aluno_id: 'a1',
                                  turma_id: 't1',
                                  tutorNome: 'Prof. Lucas',
                                  nomeTurma: 'Turma PBL',
                                  nomeDisciplina: 'EXA854',
                                  dataIngresso: '2026-03-01',
                                  ativa: true,
                                  turmaAtiva: true,
                              },
                          ]
                        : [],
                    totalPages: 1,
                    totalElements: ativa ? 1 : 0,
                    number: 0,
                    size: 100,
                });
            }),
            http.get(`${API_BASE_URL}/api/turmas/t1`, () =>
                HttpResponse.json({ id: 't1', nome: 'Turma PBL', professorNome: 'Prof. Lucas' }),
            ),
            http.get(`${API_BASE_URL}/api/turmas/t1/problemas`, () =>
                HttpResponse.json([
                    { id: 'p1', titulo: 'Problema 1', dataInicio: '2026-03-01', dataFim: '2026-03-20' },
                    { id: 'p2', titulo: 'Problema 2', dataInicio: '2026-04-01', dataFim: '2026-04-20' },
                ]),
            ),
            http.get(`${API_BASE_URL}/api/turmas/t1/sessoes`, ({ request }) => {
                const page = Number(new URL(request.url).searchParams.get('page'));
                if (page === 0) {
                    return HttpResponse.json({
                        content: [
                            { id: 's1', problemaId: 'p1', dataPlanejada: '2026-03-10', status: 'CONCLUIDA', autoavaliacao: false, avaliacaoPares: false },
                            { id: 's-plan', problemaId: 'p1', dataPlanejada: '2026-05-01', status: 'PLANEJADA', autoavaliacao: false, avaliacaoPares: false },
                        ],
                        totalPages: 2,
                        totalElements: 3,
                        number: 0,
                        size: 100,
                    });
                }
                return HttpResponse.json({
                    content: [
                        { id: 's2', problemaId: 'p-desconhecido', dataPlanejada: '2026-04-15', status: 'CONCLUIDA', autoavaliacao: false, avaliacaoPares: false },
                    ],
                    totalPages: 2,
                    totalElements: 3,
                    number: 1,
                    size: 100,
                });
            }),
            http.get(`${API_BASE_URL}/api/turma/t1/frequencia`, () =>
                HttpResponse.json({
                    resumo: { totalSessoes: 2, presencas: 2, faltas: 0, faltasJustificadas: 0, percentualFrequencia: 100 },
                    historico: [],
                }),
            ),
            http.get(`${API_BASE_URL}/api/problemas/p1/alunos/a1/notas`, () =>
                HttpResponse.json({ problemaId: 'p1', alunoId: 'a1', notaFinalProblema: 8.5, comentarioFeedback: null, dataRegistro: null, sessoes: [] }),
            ),
            // p2 retorna alunoId incorreto -> deve marcar erro: true sem quebrar a turma
            http.get(`${API_BASE_URL}/api/problemas/p2/alunos/a1/notas`, () =>
                HttpResponse.json({ problemaId: 'p2', alunoId: 'OUTRO', notaFinalProblema: 9, comentarioFeedback: null, dataRegistro: null, sessoes: [] }),
            ),
            http.get(`${API_BASE_URL}/api/sessoes/s1/meu-feedback`, () =>
                HttpResponse.json({ presente: true, faltaJustificada: false, notaSessaoFinal: 8.5, feedbackIndividual: 'Bom trabalho', tutorFotoPerfilUrl: null }),
            ),
            http.get(`${API_BASE_URL}/api/alunos/me/sessoes/s1/notas`, () =>
                HttpResponse.json({ sessaoId: 's1', problemaId: 'p1', sessaoData: '2026-03-10', notaFinal: 8.5, notaTutor: 8.5, notaAuto: null, notaPares: null, pesoNotaTutor: 100, pesoNotaAutoavaliacao: 0, pesoNotaAvaliacaoPares: 0 }),
            ),
            // s2 retorna feedback inválido (presente não booleano) e nota de outra sessão
            http.get(`${API_BASE_URL}/api/sessoes/s2/meu-feedback`, () =>
                HttpResponse.json({ presente: 'sim', faltaJustificada: false, notaSessaoFinal: null, feedbackIndividual: null, tutorFotoPerfilUrl: null }),
            ),
            http.get(`${API_BASE_URL}/api/alunos/me/sessoes/s2/notas`, () =>
                HttpResponse.json({ sessaoId: 'OUTRA-SESSAO', problemaId: 'p2', sessaoData: '2026-04-15', notaFinal: 7, notaTutor: 7, notaAuto: null, notaPares: null, pesoNotaTutor: 100, pesoNotaAutoavaliacao: 0, pesoNotaAvaliacaoPares: 0 }),
            ),
        );

        const resultado = await desempenhoService.carregar();

        expect(resultado).toHaveLength(1);
        const turma = resultado[0];
        expect(turma.erro).toBeNull();
        expect(turma.dados?.erroFrequencia).toBe(false);
        expect(turma.dados?.problemas).toEqual([
            expect.objectContaining({ nota: 8.5, erro: false }),
            expect.objectContaining({ nota: null, erro: true }),
        ]);

        // Apenas sessões CONCLUIDA, ordenadas da mais recente para a mais antiga (s2 -> s1)
        expect(turma.dados?.sessoes.map((s) => s.sessao.id)).toEqual(['s2', 's1']);
        expect(turma.dados?.sessoes[0]).toMatchObject({
            problema: 'Problema não identificado',
            feedback: null,
            erro: true,
            nota: null,
            erroNota: true,
        });
        expect(turma.dados?.sessoes[1]).toMatchObject({
            problema: 'Problema 1',
            erro: false,
            erroNota: false,
        });
    });

    it('isola falha de frequência e falha total de uma turma sem interromper as demais', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/me/turmas`, ({ request }) => {
                const ativa = new URL(request.url).searchParams.get('ativa') === 'true';
                return HttpResponse.json({
                    content: ativa
                        ? [
                              { aluno_id: 'a1', turma_id: 't-ok', tutorNome: 'T1', nomeTurma: 'Turma OK', nomeDisciplina: 'D1', dataIngresso: '2026-01-01', ativa: true, turmaAtiva: true },
                              { aluno_id: 'a1', turma_id: 't-erro', tutorNome: 'T2', nomeTurma: 'Turma Erro', nomeDisciplina: 'D2', dataIngresso: '2026-01-01', ativa: true, turmaAtiva: true },
                          ]
                        : [],
                    totalPages: 1,
                    totalElements: ativa ? 2 : 0,
                    number: 0,
                    size: 100,
                });
            }),
            http.get(`${API_BASE_URL}/api/turmas/t-ok`, () => HttpResponse.json({ id: 't-ok', nome: 'Turma OK' })),
            http.get(`${API_BASE_URL}/api/turmas/t-ok/problemas`, () => HttpResponse.json([])),
            http.get(`${API_BASE_URL}/api/turmas/t-ok/sessoes`, () =>
                HttpResponse.json({ content: [], totalPages: 0, totalElements: 0, number: 0, size: 100 }),
            ),
            http.get(`${API_BASE_URL}/api/turma/t-ok/frequencia`, () => new HttpResponse(null, { status: 500 })),
            http.get(`${API_BASE_URL}/api/turmas/t-erro`, () => new HttpResponse(null, { status: 500 })),
            http.get(`${API_BASE_URL}/api/turmas/t-erro/problemas`, () => new HttpResponse(null, { status: 500 })),
            http.get(`${API_BASE_URL}/api/turmas/t-erro/sessoes`, () => new HttpResponse(null, { status: 500 })),
            http.get(`${API_BASE_URL}/api/turma/t-erro/frequencia`, () => new HttpResponse(null, { status: 500 })),
        );

        const resultado = await desempenhoService.carregar();

        expect(resultado[0]).toMatchObject({
            id: 't-ok',
            erro: null,
            dados: { frequencia: null, erroFrequencia: true },
        });
        expect(resultado[1]).toEqual({
            id: 't-erro',
            nome: 'Turma Erro',
            dados: null,
            erro: 'Não foi possível carregar os resultados desta turma.',
        });
    });
});
