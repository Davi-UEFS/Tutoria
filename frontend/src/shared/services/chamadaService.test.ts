import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { chamadaService, type RegistrarChamadaPayload } from './chamadaService';

describe('chamadaService', () => {
    it('listarPapeis consulta GET /api/papeis', async () => {
        const papeis = [{ id: 'p1', nome: 'Coordenador', notaFixa: 1 }];
        server.use(http.get(`${API_BASE_URL}/api/papeis`, () => HttpResponse.json(papeis)));

        await expect(chamadaService.listarPapeis()).resolves.toEqual(papeis);
    });

    it('obterChamada consulta GET /api/chamada/:sessaoId', async () => {
        const chamada = {
            sessaoId: 's1',
            turmaId: 't1',
            nomeTurma: 'Turma A',
            dataPlanejada: '2026-06-01',
            participacoes: [],
        };
        server.use(http.get(`${API_BASE_URL}/api/chamada/s1`, () => HttpResponse.json(chamada)));

        await expect(chamadaService.obterChamada('s1')).resolves.toEqual(chamada);
    });

    it('salvarChamada força faltaJustificada=false para alunos presentes e preserva para ausentes', async () => {
        let payloadEnviado: RegistrarChamadaPayload | null = null;

        server.use(
            http.post(`${API_BASE_URL}/api/chamada`, async ({ request }) => {
                payloadEnviado = (await request.json()) as RegistrarChamadaPayload;
                return new HttpResponse(null, { status: 204 });
            }),
        );

        await chamadaService.salvarChamada({
            sessaoId: 's1',
            participacoes: [
                { alunoId: 'a1', presente: true, faltaJustificada: true, papelId: 'p1' },
                { alunoId: 'a2', presente: false, faltaJustificada: true, papelId: null },
                { alunoId: 'a3', presente: false, faltaJustificada: false, papelId: null },
            ],
        });

        expect(payloadEnviado).toEqual({
            sessaoId: 's1',
            participacoes: [
                { alunoId: 'a1', presente: true, faltaJustificada: false, papelId: 'p1' },
                { alunoId: 'a2', presente: false, faltaJustificada: true, papelId: null },
                { alunoId: 'a3', presente: false, faltaJustificada: false, papelId: null },
            ],
        });
    });
});
