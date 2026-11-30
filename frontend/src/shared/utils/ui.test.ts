import { describe, expect, it, vi } from 'vitest';
import { rolarParaInicio } from './ui';

describe('ui utils', () => {
    it('rolarParaInicio rola suavemente para o topo da janela', () => {
        const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

        rolarParaInicio();

        expect(scrollToSpy).toHaveBeenCalledTimes(1);
        expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

        scrollToSpy.mockRestore();
    });
});
