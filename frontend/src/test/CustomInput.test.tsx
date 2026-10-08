import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import CustomInput from '../shared/components/CustomInput.tsx';

describe('CustomInput', () => {
    it('renderiza o campo padrão (variant text) com o placeholder correto', () => {
        render(<CustomInput />);
        expect(screen.getByPlaceholderText('Digite aqui')).toBeInTheDocument();
    });

    it('renderiza as configurações corretas da variante de email', () => {
        render(<CustomInput variantType="email" />);
        expect(screen.getByText('E-mail:')).toBeInTheDocument();
        const input = screen.getByPlaceholderText('nome@exemplo.com');
        expect(input).toHaveAttribute('type', 'email');
    });

    it('permite sobrescrever a pergunta e o placeholder', () => {
        render(
            <CustomInput
                question="Confirme seu e-mail:"
                placeholder="custom@teste.com"
            />
        );
        expect(screen.getByText('Confirme seu e-mail:')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('custom@teste.com')).toBeInTheDocument();
    });

    it('permite digitar texto no campo', async () => {
        const user = userEvent.setup();
        render(<CustomInput placeholder="Digite seu nome" />);
        const input = screen.getByPlaceholderText('Digite seu nome');

        await user.type(input, 'Maria Silva');
        expect(input).toHaveValue('Maria Silva');
    });

    it('alterna a visibilidade da senha ao clicar no ícone', async () => {
        const user = userEvent.setup();
        render(<CustomInput variantType="password" />);
        const input = screen.getByPlaceholderText('Digite sua senha');

        // Inicia mascarado como password
        expect(input).toHaveAttribute('type', 'password');

        // O ícone de visibilidade (VisibilityOff) é renderizado como SVG
        const toggleIcon = document.querySelector('svg[data-testid="VisibilityOffIcon"]');
        expect(toggleIcon).toBeInTheDocument();

        if (toggleIcon) {
            await user.click(toggleIcon);
            expect(input).toHaveAttribute('type', 'text');

            const visibleIcon = document.querySelector('svg[data-testid="VisibilityIcon"]');
            expect(visibleIcon).toBeInTheDocument();

            if (visibleIcon) {
                await user.click(visibleIcon);
                expect(input).toHaveAttribute('type', 'password');
            }
        }
    });
});