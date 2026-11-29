import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { feedbackColetivoService } from './feedbackColetivoService';

describe('feedbackColetivoService', () => {
    it('consultar retorna feedback coletivo do problema', async () => {
        const respostaEsperada = {
            todasSessoesConcluidas: true,
            texto: 'Excelente evolução da turma.',
            dataRegistro: '2026-05-01T12:00:00Z',
        };

        server.use(
            http.get(`${API_BASE_URL}/api/problemas/p1/feedback-coletivo`, () =>
                HttpResponse.json(respostaEsperada),
            ),
        );

        await expect(feedbackColetivoService.consultar('p1')).resolves.toEqual(respostaEsperada);
    });

    it('registrar envia texto via POST e retorna feedback salvo', async () => {
        let body: unknown = null;

        server.use(
            http.post(`${API_BASE_URL}/api/problemas/p1/feedback-coletivo`, async ({ request }) => {
                body = await request.json();
                return HttpResponse.json({
                    todasSessoesConcluidas: true,
                    texto: 'Feedback final',
                    dataRegistro: '2026-05-01T13:00:00Z',
                });
            }),
        );

        const salvo = await feedbackColetivoService.registrar('p1', 'Feedback final');
        expect(body).toEqual({ texto: 'Feedback final' });
        expect(salvo.texto).toBe('Feedback final');
    });

    it('extrai mensagem do campo erro da API em falhas de consulta e registro', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/problemas/p1/feedback-coletivo`, () =>
                HttpResponse.json({ erro: 'Problema não encontrado.' }, { status: 404 }),
            ),
            http.post(`${API_BASE_URL}/api/problemas/p1/feedback-coletivo`, () =>
                HttpResponse.json({ erro: 'Feedback já foi registrado.' }, { status: 409 }),
            ),
        );

        await expect(feedbackColetivoService.consultar('p1')).rejects.toThrow('Problema não encontrado.');
        await expect(feedbackColetivoService.registrar('p1', 'Texto')).rejects.toThrow(
            'Feedback já foi registrado.',
        );
    });
});
