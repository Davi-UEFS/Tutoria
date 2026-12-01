import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { avaliacaoService, type AvaliacaoAlunoResponse } from './avaliacaoService';

const avaliacaoBase: AvaliacaoAlunoResponse = {
    sessaoId: 's1',
    alunoId: 'a1',
    presente: true,
    itens: [],
    notaTutorSessao: 8,
    papelNome: 'Coordenador',
    notaFixaPapel: null,
    notaComPapel: 8.5,
    notaSessaoFinal: 8.5,
    bonusPapelMaximo: 1,
    nivelAvaliacaoPapel: 2,
    percentualAvaliacaoPapel: 50,
    descricaoAvaliacaoPapel: 'Bom',
    bonusPapel: 0.5,
    rubricasPapel: [],
};

describe('avaliacaoService', () => {
    it('salvarNotaDireta envia nota via PUT e propaga erro formatado da API', async () => {
        let body: unknown = null;

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/a1/nota-direta`, async ({ request }) => {
                body = await request.json();
                return HttpResponse.json(avaliacaoBase);
            }),
        );

        const res = await avaliacaoService.salvarNotaDireta('s1', 'a1', 9.2);
        expect(body).toEqual({ nota: 9.2 });
        expect(res.notaTutorSessao).toBe(8);

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/a1/nota-direta`, () =>
                HttpResponse.json({ erro: 'Nota fora da faixa permitida.' }, { status: 400 }),
            ),
        );

        await expect(avaliacaoService.salvarNotaDireta('s1', 'a1', 15)).rejects.toThrow(
            'Nota fora da faixa permitida.',
        );
    });

    it('avaliarAluno e obterAvaliacao executam PUT/GET e tratam campo message em erro', async () => {
        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/a1`, () =>
                HttpResponse.json(avaliacaoBase),
            ),
            http.get(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/a1`, () =>
                HttpResponse.json({ message: 'Avaliação não encontrada.' }, { status: 404 }),
            ),
        );

        await expect(
            avaliacaoService.avaliarAluno('s1', 'a1', { itens: [], nivelAvaliacaoPapel: null }),
        ).resolves.toEqual(avaliacaoBase);

        await expect(avaliacaoService.obterAvaliacao('s1', 'a1')).rejects.toThrow(
            'Avaliação não encontrada.',
        );
    });

    it('obterDecisaoNotas e atualizarDecisaoNotas chamam os endpoints corretos', async () => {
        const decisao = {
            alunoId: 'a1',
            excluirAutoavaliacao: true,
            excluirAvaliacaoPares: false,
            notaTutor: 8,
            notaAutoavaliacao: 9,
            notaAvaliacaoPares: 7,
            notaSessaoFinal: 7.8,
            papelNome: null,
            bonusPapelMaximo: null,
            nivelAvaliacaoPapel: null,
            bonusPapel: null,
            notaTutorBase: 8,
            justificativaAutoavaliacao: 'Contribuí com o grupo.',
        };

        let putBody: unknown = null;

        server.use(
            http.get(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/a1/decisao-notas`, () =>
                HttpResponse.json(decisao),
            ),
            http.put(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/a1/decisao-notas`, async ({ request }) => {
                putBody = await request.json();
                return HttpResponse.json(decisao);
            }),
        );

        await expect(avaliacaoService.obterDecisaoNotas('s1', 'a1')).resolves.toEqual(decisao);
        await avaliacaoService.atualizarDecisaoNotas('s1', 'a1', {
            excluirAutoavaliacao: true,
            excluirAvaliacaoPares: false,
        });
        expect(putBody).toEqual({ excluirAutoavaliacao: true, excluirAvaliacaoPares: false });
    });

    it('obterRevisaoNotasSessao usa o endpoint dedicado quando disponível', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/sessoes/s1/revisao-notas`, () =>
                HttpResponse.json([
                    {
                        alunoId: 'a1',
                        notaTutor: 9,
                        notaAutoavaliacao: 8,
                        notaAvaliacaoPares: 8.5,
                        notaSessaoFinal: 8.7,
                        pesoNotaTutor: 60,
                        pesoAutoavaliacao: 20,
                        pesoAvaliacaoPares: 20,
                    },
                ]),
            ),
        );

        const mapa = await avaliacaoService.obterRevisaoNotasSessao('t1', 's1', ['a1'], {});

        expect(mapa.a1.notaSessaoFinal).toBe(8.7);
        expect(mapa.a1.pesoNotaTutor).toBe(60);
    });

    it('obterRevisaoNotasSessao faz fallback combinando autoavaliação, histórico, turma e avaliações do tutor', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/sessoes/s1/revisao-notas`, () =>
                new HttpResponse(null, { status: 404 }),
            ),
            http.get(`${API_BASE_URL}/api/sessoes/s1/avaliacoes/autoavaliacao/todas`, () =>
                HttpResponse.json({
                    autoavaliacoes: [{ avaliadoId: 'a1', notaEfetiva: 9.2 }],
                }),
            ),
            http.get(`${API_BASE_URL}/api/turmas/t1/historico-desempenho`, () =>
                HttpResponse.json({
                    alunos: [
                        {
                            alunoId: 'a1',
                            notasDaTurma: {
                                historico: [
                                    {
                                        sessaoId: 's1',
                                        notaFinal: 8.8,
                                        notaTutor: 8,
                                        notaTutorComPapel: 8.5,
                                        notaAuto: 7,
                                        notaPares: 9,
                                        pesoNotaTutor: 70,
                                        pesoNotaAutoavaliacao: null,
                                        pesoNotaAvaliacaoPares: 15,
                                    },
                                ],
                            },
                        },
                    ],
                }),
            ),
            http.get(`${API_BASE_URL}/api/turmas/t1`, () =>
                HttpResponse.json({
                    pesoTutor: 60,
                    pesoAutovaliacao: 20,
                    pesoAvaliacaoPares: 20,
                }),
            ),
        );

        const mapa = await avaliacaoService.obterRevisaoNotasSessao(
            't1',
            's1',
            ['a1', 'a2'],
            {
                a2: { ...avaliacaoBase, alunoId: 'a2', notaComPapel: null, notaTutorSessao: 7.5 },
            },
        );

        // a1: prioriza notaTutorComPapel do histórico, autoavaliacao do endpoint dedicado e fallback de peso da turma
        expect(mapa.a1).toEqual({
            alunoId: 'a1',
            notaTutor: 8.5,
            notaAutoavaliacao: 9.2,
            notaAvaliacaoPares: 9,
            notaSessaoFinal: 8.8,
            pesoNotaTutor: 70,
            pesoAutoavaliacao: 20,
            pesoAvaliacaoPares: 15,
        });

        // a2: sem histórico nem autoavaliação -> usa notaTutorSessao do objeto avaliacoesTutor e pesos da turma
        expect(mapa.a2).toEqual({
            alunoId: 'a2',
            notaTutor: 7.5,
            notaAutoavaliacao: null,
            notaAvaliacaoPares: null,
            notaSessaoFinal: null,
            pesoNotaTutor: 60,
            pesoAutoavaliacao: 20,
            pesoAvaliacaoPares: 20,
        });
    });

    it('salvarRevisaoNotasSessao retorna lista no sucesso e null em caso de falha', async () => {
        const payload = {
            sessaoId: 's1',
            alunos: [
                {
                    alunoId: 'a1',
                    pesoNotaTutor: 60,
                    pesoAutoavaliacao: 20,
                    pesoAvaliacaoPares: 20,
                    notaSessaoFinal: 8.5,
                },
            ],
        };

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/revisao-notas`, () =>
                HttpResponse.json([{ alunoId: 'a1', notaSessaoFinal: 8.5 }]),
            ),
        );

        const salvo = await avaliacaoService.salvarRevisaoNotasSessao('s1', payload);
        expect(salvo).toHaveLength(1);

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/revisao-notas`, () =>
                new HttpResponse(null, { status: 500 }),
            ),
        );

        await expect(avaliacaoService.salvarRevisaoNotasSessao('s1', payload)).resolves.toBeNull();
    });
});
