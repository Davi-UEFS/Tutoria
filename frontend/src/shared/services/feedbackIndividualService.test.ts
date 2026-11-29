import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { buscarMeuFeedback, salvarFeedback } from './feedbackIndividualService';

describe('feedbackIndividualService', () => {
    it('buscarMeuFeedback consulta GET /api/sessoes/:id/meu-feedback', async () => {
        const dto = {
            presente: true,
            faltaJustificada: false,
            notaSessaoFinal: 9.0,
            feedbackIndividual: 'Ótima participação',
            tutorFotoPerfilUrl: null,
        };

        server.use(
            http.get(`${API_BASE_URL}/api/sessoes/s1/meu-feedback`, () => HttpResponse.json(dto)),
        );

        await expect(buscarMeuFeedback('s1')).resolves.toEqual(dto);
    });

    it('salvarFeedback envia PUT e formata erros de backend (erro e message)', async () => {
        let body: unknown = null;

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/feedback/a1`, async ({ request }) => {
                body = await request.json();
                return new HttpResponse(null, { status: 204 });
            }),
        );

        await salvarFeedback('s1', 'a1', { feedbackIndividual: 'Continue assim.' });
        expect(body).toEqual({ feedbackIndividual: 'Continue assim.' });

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/feedback/a1`, () =>
                HttpResponse.json({ erro: 'Aluno não pertence à sessão.' }, { status: 400 }),
            ),
        );
        await expect(
            salvarFeedback('s1', 'a1', { feedbackIndividual: 'Texto' }),
        ).rejects.toThrow('Aluno não pertence à sessão.');

        server.use(
            http.put(`${API_BASE_URL}/api/sessoes/s1/feedback/a1`, () =>
                HttpResponse.json({ message: 'Acesso negado.' }, { status: 403 }),
            ),
        );
        await expect(
            salvarFeedback('s1', 'a1', { feedbackIndividual: 'Texto' }),
        ).rejects.toThrow('Acesso negado.');
    });
});
