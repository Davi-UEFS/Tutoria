import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SalaCodeInput from './SalaCodeInput';

describe('SalaCodeInput', () => {
    it('mantém o botão desabilitado quando vazio ou apenas espaços e submete código com trim', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<SalaCodeInput onSubmit={onSubmit} />);

        const input = screen.getByPlaceholderText('Ex: AFF36B');
        const botao = screen.getByRole('button', { name: 'Entrar' });

        expect(botao).toBeDisabled();

        await user.type(input, '   ');
        expect(botao).toBeDisabled();

        await user.clear(input);
        await user.type(input, '  ABC123  ');
        expect(botao).toBeEnabled();

        await user.click(botao);
        expect(onSubmit).toHaveBeenCalledWith('ABC123');
    });

    it('submete ao pressionar Enter e respeita modo controlado e disabled', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        const onSubmit = vi.fn();

        const { rerender } = render(
            <SalaCodeInput value="COD99" onChange={onChange} onSubmit={onSubmit} />,
        );

        const input = screen.getByPlaceholderText('Ex: AFF36B');
        await user.type(input, '{Enter}');
        expect(onSubmit).toHaveBeenCalledWith('COD99');

        rerender(
            <SalaCodeInput value="COD99" onChange={onChange} onSubmit={onSubmit} disabled />,
        );

        expect(screen.getByPlaceholderText('Ex: AFF36B')).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled();
    });
});
