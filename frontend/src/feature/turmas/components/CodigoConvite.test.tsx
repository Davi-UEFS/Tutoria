import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copiarTexto } from '../utils/copiarTexto';
import CodigoConvite from './CodigoConvite';

vi.mock('../utils/copiarTexto', () => ({
    copiarTexto: vi.fn(),
}));

describe('CodigoConvite', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.resetAllMocks();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('exibe traço e desabilita botões quando código e link são nulos', () => {
        render(<CodigoConvite codigo={null} linkAcesso={null} />);

        expect(screen.getByText('—')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Copiar$/i })).toBeDisabled();
        expect(
            screen.getByRole('button', { name: 'Copiar link de acesso da turma' }),
        ).toBeDisabled();
    });

    it('copia código e link exibindo feedback temporário que some após 2,2 segundos', async () => {
        vi.mocked(copiarTexto).mockResolvedValueOnce(true).mockResolvedValueOnce(false);

        render(
            <CodigoConvite
                codigo="ABC123"
                linkAcesso="https://tutoria.app/entrar/ABC123"
            />,
        );

        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: /Copiar$/i }));
        });
        expect(copiarTexto).toHaveBeenCalledWith('ABC123');
        expect(screen.getByRole('status')).toHaveTextContent('Código copiado!');

        act(() => {
            vi.advanceTimersByTime(2200);
        });
        expect(screen.getByRole('status')).toHaveTextContent('');

        await act(async () => {
            fireEvent.click(
                screen.getByRole('button', { name: 'Copiar link de acesso da turma' }),
            );
        });
        expect(copiarTexto).toHaveBeenCalledWith('https://tutoria.app/entrar/ABC123');
        expect(screen.getByRole('status')).toHaveTextContent('Não foi possível copiar.');
    });
});
