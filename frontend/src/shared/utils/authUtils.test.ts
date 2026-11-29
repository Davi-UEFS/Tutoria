import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAuthSession, isTokenValid } from './authUtils';

function criarJwt(payload: Record<string, unknown>, base64Url = false): string {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    let body = btoa(JSON.stringify(payload));
    if (base64Url) {
        body = body.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return `${header}.${body}.assinatura`;
}

describe('authUtils', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-06-01T12:00:00Z'));
    });

    afterEach(() => {
        vi.useRealTimers();
        localStorage.clear();
    });

    describe('isTokenValid', () => {
        it('retorna false quando o token é null ou string vazia', () => {
            expect(isTokenValid(null)).toBe(false);
            expect(isTokenValid('')).toBe(false);
        });

        it('retorna false quando o token não possui exatamente 3 partes', () => {
            expect(isTokenValid('token-simples')).toBe(false);
            expect(isTokenValid('parte1.parte2')).toBe(false);
            expect(isTokenValid('a.b.c.d')).toBe(false);
        });

        it('retorna false quando o payload não é base64 ou JSON válido', () => {
            expect(isTokenValid('header.@@@invalido@@@.sig')).toBe(false);
            expect(isTokenValid(`header.${btoa('nao-e-json')}.sig`)).toBe(false);
        });

        it('retorna false quando o payload não possui exp numérico', () => {
            expect(isTokenValid(criarJwt({ sub: '123' }))).toBe(false);
            expect(isTokenValid(criarJwt({ exp: '9999999999' }))).toBe(false);
            expect(isTokenValid(criarJwt({ exp: null }))).toBe(false);
        });

        it('retorna true para token com exp no futuro', () => {
            const expFuturo = Math.floor(Date.now() / 1000) + 3600;
            expect(isTokenValid(criarJwt({ sub: 'user-1', exp: expFuturo }))).toBe(true);
        });

        it('decodifica corretamente payload em formato base64url sem padding', () => {
            const expFuturo = Math.floor(Date.now() / 1000) + 600;
            // Inclui caracteres especiais para forçar + e / no base64 padrão -> - e _ no base64url
            const token = criarJwt({ sub: 'usuário?>?>>', exp: expFuturo }, true);
            expect(isTokenValid(token)).toBe(true);
        });

        it('retorna false para token expirado ou exatamente no instante de expiração', () => {
            const agoraSegundos = Date.now() / 1000;
            expect(isTokenValid(criarJwt({ exp: agoraSegundos - 1 }))).toBe(false);
            expect(isTokenValid(criarJwt({ exp: agoraSegundos }))).toBe(false);
        });
    });

    describe('clearAuthSession', () => {
        it('remove apenas @token e @user preservando demais chaves do localStorage', () => {
            localStorage.setItem('@token', 'jwt-valido');
            localStorage.setItem('@user', JSON.stringify({ nome: 'Maria' }));
            localStorage.setItem('@tutorial-tutore:aluno:1', 'concluido');

            clearAuthSession();

            expect(localStorage.getItem('@token')).toBeNull();
            expect(localStorage.getItem('@user')).toBeNull();
            expect(localStorage.getItem('@tutorial-tutore:aluno:1')).toBe('concluido');
        });
    });
});
