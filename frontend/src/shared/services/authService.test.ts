import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { API_BASE_URL } from './api';
import { authService } from './authService';

describe('authService', () => {
    it('login envia credenciais para /api/auth/login e retorna os dados autenticados', async () => {
        let payloadRecebido: unknown = null;

        server.use(
            http.post(`${API_BASE_URL}/api/auth/login`, async ({ request }) => {
                payloadRecebido = await request.json();
                return HttpResponse.json({
                    token: 'jwt-123',
                    nome: 'Maria Silva',
                    tipo: 'TUTOR',
                    fotoPerfilUrl: 'https://cdn/foto.png',
                });
            }),
        );

        const resposta = await authService.login({
            email: 'maria@uefs.br',
            senha: 'segredo',
        });

        expect(payloadRecebido).toEqual({ email: 'maria@uefs.br', senha: 'segredo' });
        expect(resposta).toEqual({
            token: 'jwt-123',
            nome: 'Maria Silva',
            tipo: 'TUTOR',
            fotoPerfilUrl: 'https://cdn/foto.png',
        });
    });

    it('solicitarRecuperacao envia e-mail para /api/recuperacao-senha', async () => {
        let payloadRecebido: unknown = null;

        server.use(
            http.post(`${API_BASE_URL}/api/recuperacao-senha`, async ({ request }) => {
                payloadRecebido = await request.json();
                return new HttpResponse(null, { status: 204 });
            }),
        );

        await expect(
            authService.solicitarRecuperacao({ email: 'aluno@uefs.br' }),
        ).resolves.toBeUndefined();
        expect(payloadRecebido).toEqual({ email: 'aluno@uefs.br' });
    });

    it('redefinirSenha envia email, código e novaSenha para /api/recuperacao-senha/redefinir', async () => {
        let payloadRecebido: unknown = null;

        server.use(
            http.post(`${API_BASE_URL}/api/recuperacao-senha/redefinir`, async ({ request }) => {
                payloadRecebido = await request.json();
                return new HttpResponse(null, { status: 200 });
            }),
        );

        await authService.redefinirSenha({
            email: 'aluno@uefs.br',
            codigo: 123456,
            novaSenha: 'NovaSenha@1',
        });

        expect(payloadRecebido).toEqual({
            email: 'aluno@uefs.br',
            codigo: 123456,
            novaSenha: 'NovaSenha@1',
        });
    });

    it('propaga rejeição quando o servidor responde com erro', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/auth/login`, () =>
                HttpResponse.json({ erro: 'Credenciais inválidas' }, { status: 401 }),
            ),
        );

        await expect(
            authService.login({ email: 'x@uefs.br', senha: 'errada' }),
        ).rejects.toThrow();
    });
});
