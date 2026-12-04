import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { baixarArquivoRelatorio } from './relatorio';

describe('baixarArquivoRelatorio', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        document.body.innerHTML = '';
    });

    it('cria link com nome sanitizado, dispara download, remove o link e revoga a URL após 1s', () => {
        const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:relatorio-123');
        const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

        const blob = new Blob(['conteudo'], { type: 'application/pdf' });
        baixarArquivoRelatorio(blob, 'turma/2026 @1', 'pdf');

        expect(createObjectURL).toHaveBeenCalledWith(blob);
        expect(clickSpy).toHaveBeenCalledTimes(1);
        const link = clickSpy.mock.instances[0] as HTMLAnchorElement;
        expect(link.href).toBe('blob:relatorio-123');
        expect(link.download).toBe('relatorio-turma-turma_2026__1.pdf');
        expect(document.body.contains(link)).toBe(false);

        expect(revokeObjectURL).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1000);
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:relatorio-123');
    });

    it('define extensão .xlsx corretamente', () => {
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:excel');
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

        baixarArquivoRelatorio(new Blob(['xlsx']), 'abc-123_XYZ', 'xlsx');

        const link = clickSpy.mock.instances[0] as HTMLAnchorElement;
        expect(link.download).toBe('relatorio-turma-abc-123_XYZ.xlsx');
    });

    it('gera um nome próprio para o relatório da sessão', () => {
        const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:sessao');
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

        baixarArquivoRelatorio(new Blob(['pdf']), 'sessao/2026 @1', 'pdf', 'sessao');

        const link = clickSpy.mock.instances[0] as HTMLAnchorElement;
        expect(link.download).toBe('relatorio-sessao-sessao_2026__1.pdf');
    });

    it('remove o link e agenda revogação da URL mesmo quando click() lança erro', () => {
        vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:erro');
        const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
            throw new Error('Falha no clique');
        });

        expect(() => baixarArquivoRelatorio(new Blob(['x']), 't1', 'pdf')).toThrow('Falha no clique');
        expect(document.querySelector('a')).toBeNull();

        vi.advanceTimersByTime(1000);
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:erro');
    });
});
