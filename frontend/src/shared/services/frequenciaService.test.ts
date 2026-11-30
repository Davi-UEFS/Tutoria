import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { frequenciaService } from './frequenciaService';

const frequenciaMock = {
    resumo: {
        totalSessoes: 4,
        presencas: 3,
        faltas: 1,
        faltasJustificadas: 0,
        percentualFrequencia: 75,
    },
    historico: [],
};

describe('frequenciaService', () => {
    it('buscarGeral consulta GET /api/me/frequencia', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/me/frequencia`, () => HttpResponse.json(frequenciaMock)),
        );

        await expect(frequenciaService.buscarGeral()).resolves.toEqual(frequenciaMock);
    });

    it('buscarPorTurma consulta GET /api/turma/:id/frequencia', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/turma/turma-1/frequencia`, () =>
                HttpResponse.json(frequenciaMock),
            ),
        );

        await expect(frequenciaService.buscarPorTurma('turma-1')).resolves.toEqual(frequenciaMock);
    });

    it('buscarPorProblema consulta GET /api/problema/:id/frequencia', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/problema/prob-1/frequencia`, () =>
                HttpResponse.json(frequenciaMock),
            ),
        );

        await expect(frequenciaService.buscarPorProblema('prob-1')).resolves.toEqual(frequenciaMock);
    });

    it('buscarPorSessao consulta GET /api/sessao/:id/frequencia', async () => {
        const item = {
            sessaoId: 's1',
            problemaId: 'p1',
            problemaNome: 'Problema 1',
            sessaoData: '2026-04-01',
            horarioChamada: '2026-04-01T14:00:00Z',
            presente: true,
            faltaJustificada: false,
        };

        server.use(
            http.get(`${API_BASE_URL}/api/sessao/s1/frequencia`, () => HttpResponse.json(item)),
        );

        await expect(frequenciaService.buscarPorSessao('s1')).resolves.toEqual(item);
    });
});
