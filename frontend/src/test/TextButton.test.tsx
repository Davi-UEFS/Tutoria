import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import TextButton from '../shared/components/TextButton';

describe('TextButton', () => {
    it('renderiza o texto do botão corretamente', () => {
        render(<TextButton text="Esqueci minha senha" onClick={() => { }} />);
        expect(screen.getByRole('button', { name: /esqueci minha senha/i })).toBeInTheDocument();
    });

    it('chama onClick quando clicado', async () => {
        const handleClick = vi.fn();
        const user = userEvent.setup();

        render(<TextButton text="Cadastre-se" onClick={handleClick} />);
        const button = screen.getByRole('button', { name: /cadastre-se/i });

        await user.click(button);
        expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('aplica textDecoration underline por padrão', () => {
        render(<TextButton text="Termos de uso" onClick={() => { }} />);
        const button = screen.getByRole('button', { name: /termos de uso/i });
        expect(button).toHaveStyle({ textDecoration: 'underline' });
    });

    it('aplica estilização correta para a variante "medium"', () => {
        render(<TextButton text="Criar conta" variant="medium" onClick={() => { }} />);
        const button = screen.getByRole('button', { name: /criar conta/i });
        expect(button).toBeInTheDocument();
        expect(button).toHaveStyle({ textDecoration: 'none' });
    });
});