import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { api, API_BASE_URL } from './api';

describe('api (axios interceptors)', () => {
    const originalLocation = window.location;
    let replaceMock: ReturnType<typeof vi.fn>;

    function mockLocation(pathname: string) {
        replaceMock = vi.fn();
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: {
                ...originalLocation,
                pathname,
                replace: replaceMock,
            },
        });
    }

    beforeEach(() => {
        localStorage.clear();
        mockLocation('/aluno/turmas');
    });

    afterEach(() => {
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: originalLocation,
        });
        localStorage.clear();
        vi.restoreAllMocks();
    });

    it('anexa o header Authorization Bearer quando existe @token no localStorage', async () => {
        let authHeaderRecebido: string | null = null;
        localStorage.setItem('@token', 'meu-jwt-123');

        server.use(
            http.get(`${API_BASE_URL}/api/teste-auth`, ({ request }) => {
                authHeaderRecebido = request.headers.get('authorization');
                return HttpResponse.json({ ok: true });
            }),
        );

        const response = await api.get('/api/teste-auth');

        expect(response.data).toEqual({ ok: true });
        expect(authHeaderRecebido).toBe('Bearer meu-jwt-123');
    });

    it('não envia header Authorization quando não há token salvo', async () => {
        let authHeaderRecebido: string | null = 'nao-verificado';

        server.use(
            http.get(`${API_BASE_URL}/api/teste-sem-auth`, ({ request }) => {
                authHeaderRecebido = request.headers.get('authorization');
                return HttpResponse.json({ ok: true });
            }),
        );

        await api.get('/api/teste-sem-auth');

        expect(authHeaderRecebido).toBeNull();
    });

    it('limpa sessão e redireciona para /login em 401 de endpoint protegido', async () => {
        localStorage.setItem('@token', 'token-expirado');
        localStorage.setItem('@user', JSON.stringify({ nome: 'Ana' }));

        server.use(
            http.get(`${API_BASE_URL}/api/turmas`, () =>
                HttpResponse.json({ erro: 'Não autorizado' }, { status: 401 }),
            ),
        );

        await expect(api.get('/api/turmas')).rejects.toThrow();

        expect(localStorage.getItem('@token')).toBeNull();
        expect(localStorage.getItem('@user')).toBeNull();
        expect(replaceMock).toHaveBeenCalledWith('/login');
    });

    it('limpa sessão em 401 mas não redireciona novamente quando já está em /login', async () => {
        mockLocation('/login');
        localStorage.setItem('@token', 'token-expirado');

        server.use(
            http.get(`${API_BASE_URL}/api/turmas`, () =>
                HttpResponse.json({ erro: 'Não autorizado' }, { status: 401 }),
            ),
        );

        await expect(api.get('/api/turmas')).rejects.toThrow();

        expect(localStorage.getItem('@token')).toBeNull();
        expect(replaceMock).not.toHaveBeenCalled();
    });

    it.each([
        '/api/auth/login',
        '/api/usuarios/alunos',
        '/api/recuperacao-senha',
    ])('não limpa sessão nem redireciona em 401 para endpoint público %s', async (endpoint) => {
        localStorage.setItem('@token', 'token-existente');

        server.use(
            http.post(`${API_BASE_URL}${endpoint}`, () =>
                HttpResponse.json({ erro: 'Falha' }, { status: 401 }),
            ),
        );

        await expect(api.post(endpoint, {})).rejects.toThrow();

        expect(localStorage.getItem('@token')).toBe('token-existente');
        expect(replaceMock).not.toHaveBeenCalled();
    });

    it('não limpa sessão nem redireciona para erros diferentes de 401 (ex.: 403 ou 500)', async () => {
        localStorage.setItem('@token', 'token-valido');

        server.use(
            http.get(`${API_BASE_URL}/api/turmas`, () =>
                HttpResponse.json({ erro: 'Proibido' }, { status: 403 }),
            ),
        );

        await expect(api.get('/api/turmas')).rejects.toThrow();

        expect(localStorage.getItem('@token')).toBe('token-valido');
        expect(replaceMock).not.toHaveBeenCalled();
    });
});
