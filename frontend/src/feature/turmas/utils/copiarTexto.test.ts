import { afterEach, describe, expect, it, vi } from 'vitest';
import { copiarTexto } from './copiarTexto';

describe('copiarTexto', () => {
    const originalIsSecureContext = window.isSecureContext;
    const originalClipboard = navigator.clipboard;
    const originalExecCommand = document.execCommand;

    afterEach(() => {
        Object.defineProperty(window, 'isSecureContext', {
            value: originalIsSecureContext,
            configurable: true,
        });
        Object.defineProperty(navigator, 'clipboard', {
            value: originalClipboard,
            configurable: true,
        });
        document.execCommand = originalExecCommand;
        vi.restoreAllMocks();
    });

    it('usa navigator.clipboard.writeText quando disponível em contexto seguro', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

        const resultado = await copiarTexto('ABC123');

        expect(resultado).toBe(true);
        expect(writeText).toHaveBeenCalledWith('ABC123');
    });

    it('cai para o fallback document.execCommand quando clipboard.writeText falha', async () => {
        const writeText = vi.fn().mockRejectedValue(new Error('Permissão negada'));
        Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        document.execCommand = vi.fn().mockReturnValue(true);

        const resultado = await copiarTexto('COD-FALLBACK');

        expect(resultado).toBe(true);
        expect(document.execCommand).toHaveBeenCalledWith('copy');
        expect(document.querySelector('textarea')).toBeNull();
    });

    it('usa fallback diretamente quando fora de contexto seguro', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true });
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
        document.execCommand = vi.fn().mockReturnValue(true);

        const resultado = await copiarTexto('HTTP-TEXTO');

        expect(resultado).toBe(true);
        expect(writeText).not.toHaveBeenCalled();
        expect(document.execCommand).toHaveBeenCalledWith('copy');
    });

    it('retorna false quando fallback retorna false ou lança exceção', async () => {
        Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true });
        document.execCommand = vi.fn().mockReturnValue(false);

        expect(await copiarTexto('FALHA-1')).toBe(false);

        document.execCommand = vi.fn(() => {
            throw new Error('Não suportado');
        });

        expect(await copiarTexto('FALHA-2')).toBe(false);
    });
});
