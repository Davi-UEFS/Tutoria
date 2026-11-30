import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import EntrarSalaModal from './EntrarSalaModal';

describe('EntrarSalaModal', () => {
    it('pré-preenche o código inicial, chama onEntrarCodigo e fecha ao submeter', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const onEntrarCodigo = vi.fn();

        render(
            <EntrarSalaModal
                open
                initialCodigo="SALA42"
                onClose={onClose}
                onEntrarCodigo={onEntrarCodigo}
            />,
        );

        const input = screen.getByPlaceholderText('Ex: AFF36B');
        expect(input).toHaveValue('SALA42');

        await user.click(screen.getByRole('button', { name: /^Entrar$/i }));

        expect(onEntrarCodigo).toHaveBeenCalledWith('SALA42');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('chama onClose ao clicar em Cancelar e não renderiza quando fechado', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();

        const { rerender } = render(
            <EntrarSalaModal open onClose={onClose} />,
        );

        await user.click(screen.getByRole('button', { name: 'Cancelar' }));
        expect(onClose).toHaveBeenCalledTimes(1);

        rerender(<EntrarSalaModal open={false} onClose={onClose} />);
        await waitFor(() => {
            expect(screen.queryByText('Entrar em sala')).not.toBeInTheDocument();
        });
    });
});
