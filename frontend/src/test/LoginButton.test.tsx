import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import LoginButton from '../feature/auth/components/LoginButton';

describe('LoginButton', () => {
    it('renderiza o texto fornecido', () => {
        render(<LoginButton text="Entrar na conta" onClick={() => { }} />);
        expect(screen.getByRole('button', { name: /entrar na conta/i })).toBeInTheDocument();
    });

    it('dispara o evento onClick ao ser acionado', async () => {
        const handleClick = vi.fn();
        const user = userEvent.setup();

        render(<LoginButton text="Entrar" onClick={handleClick} />);
        const button = screen.getByRole('button', { name: /entrar/i });

        await user.click(button);
        expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('renderiza com dimensões customizadas quando informadas', () => {
        render(
            <LoginButton
                text="Acessar"
                onClick={() => { }}
                width="200px"
                height="48px"
            />
        );
        const button = screen.getByRole('button', { name: /acessar/i });
        expect(button).toHaveStyle({ width: '200px', height: '48px' });
    });
});