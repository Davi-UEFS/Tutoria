import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { API_BASE_URL } from '../../../shared/services/api';
import { buscarMetricasDaTurma } from './metricasTurmaService';

describe('metricasTurmaService', () => {
    it('busca métricas da turma em GET /api/turmas/:turmaId/metricas', async () => {
        const metricas = {
            mediaTurma: 8.2,
            presenca: 90,
            coberturaAvaliacao: 100,
            faltasJustificadas: 1,
            faltasNaoJustificadas: 2,
            sessoesConcluidas: 4,
            sessoesPlanejadas: 2,
            sessoesTotais: 6,
            alunos: 10,
            evolucao: [],
            mediasPorAluno: [8.2],
            criterios: [],
        };

        server.use(
            http.get(`${API_BASE_URL}/api/turmas/t1/metricas`, () => HttpResponse.json(metricas)),
        );

        await expect(buscarMetricasDaTurma('t1')).resolves.toEqual(metricas);
    });
});
