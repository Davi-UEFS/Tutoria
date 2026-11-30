import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FeedbackSnackbar } from './FeedbackSnackbar';

describe('FeedbackSnackbar', () => {
    it('não renderiza alerta quando message é null', () => {
        render(<FeedbackSnackbar message={null} onClose={vi.fn()} />);

        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('exibe a mensagem informada e chama onClose ao fechar o alerta', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();

        render(
            <FeedbackSnackbar
                message="Alterações salvas com sucesso."
                severity="success"
                onClose={onClose}
            />,
        );

        expect(screen.getByRole('alert')).toHaveTextContent('Alterações salvas com sucesso.');

        await user.click(screen.getByRole('button', { name: /close/i }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
