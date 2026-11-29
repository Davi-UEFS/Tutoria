import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AppScreenHeader from './AppScreenHeader';

describe('AppScreenHeader', () => {
    it('renderiza o título e chama onBack quando fornecido', async () => {
        const user = userEvent.setup();
        const onBack = vi.fn();

        render(<AppScreenHeader title="Nova sala" onBack={onBack} />);

        expect(screen.getByRole('heading', { name: 'Nova sala' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Voltar' }));
        expect(onBack).toHaveBeenCalledTimes(1);
    });

    it('chama window.history.back quando onBack não é fornecido', async () => {
        const user = userEvent.setup();
        const historyBackSpy = vi.spyOn(window.history, 'back').mockImplementation(() => {});

        render(<AppScreenHeader title="Criar conta" />);

        await user.click(screen.getByRole('button', { name: 'Voltar' }));
        expect(historyBackSpy).toHaveBeenCalledTimes(1);

        historyBackSpy.mockRestore();
    });
});
