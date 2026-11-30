import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { detalhesProblemaService } from './detalhesProblemaService';
import type { Sessao } from './sessaoService';

const sessoes: Sessao[] = [
    { id: 's1', problemaId: 'p1', dataPlanejada: '2026-04-01', status: 'CONCLUIDA', autoavaliacao: false, avaliacaoPares: false },
    { id: 's2', problemaId: 'p1', dataPlanejada: '2026-04-08', status: 'CONCLUIDA', autoavaliacao: false, avaliacaoPares: false },
    { id: 's3', problemaId: 'p1', dataPlanejada: '2026-04-15', status: 'PLANEJADA', autoavaliacao: false, avaliacaoPares: false },
];

describe('detalhesProblemaService', () => {
    it('calcula média das notas finais do problema alvo e frequência das sessões concluídas', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/historico-desempenho`, () =>
                HttpResponse.json({
                    alunos: [
                        {
                            problemas: [
                                { problemaId: 'p1', notas: { resumo: { mediaFinal: 8 } } },
                                { problemaId: 'p2', notas: { resumo: { mediaFinal: 2 } } },
                            ],
                        },
                        {
                            problemas: [
                                { problemaId: 'p1', notas: { resumo: { mediaFinal: 10 } } },
                            ],
                        },
                        {
                            problemas: [
                                { problemaId: 'p1', notas: { resumo: { mediaFinal: null } } },
                            ],
                        },
                    ],
                }),
            ),
            http.get(`${API_BASE_URL}/api/chamada/s1`, () =>
                HttpResponse.json({
                    participacoes: [{ presente: true }, { presente: false }],
                }),
            ),
            http.get(`${API_BASE_URL}/api/chamada/s2`, () =>
                HttpResponse.json({
                    participacoes: [{ presente: true }, { presente: true }],
                }),
            ),
        );

        const indicadores = await detalhesProblemaService.carregarIndicadores('t1', 'p1', sessoes);

        expect(indicadores).toEqual({
            media: 9,
            frequencia: 75,
            avisos: [],
        });
    });

    it('retorna null quando não há notas ou sessões concluídas', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/historico-desempenho`, () =>
                HttpResponse.json({ alunos: [] }),
            ),
        );

        const indicadores = await detalhesProblemaService.carregarIndicadores('t1', 'p1', [sessoes[2]]);

        expect(indicadores).toEqual({
            media: null,
            frequencia: null,
            avisos: [],
        });
    });

    it('registra avisos independentes quando notas ou frequência falham', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/historico-desempenho`, () =>
                new HttpResponse(null, { status: 500 }),
            ),
            http.get(`${API_BASE_URL}/api/chamada/s1`, () =>
                new HttpResponse(null, { status: 500 }),
            ),
            http.get(`${API_BASE_URL}/api/chamada/s2`, () =>
                new HttpResponse(null, { status: 500 }),
            ),
        );

        const indicadores = await detalhesProblemaService.carregarIndicadores('t1', 'p1', sessoes);

        expect(indicadores.media).toBeNull();
        expect(indicadores.frequencia).toBeNull();
        expect(indicadores.avisos).toEqual([
            'Não foi possível carregar a média do problema.',
            'Não foi possível carregar a frequência do problema.',
        ]);
    });
});
