import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SessaoHeader } from './SessaoHeader';

describe('SessaoHeader Component', () => {
    it('deve renderizar o título, data e hora da sessão', () => {
        render(
            <SessaoHeader 
                titulo="Sessão 2" 
                data="16/10/2026" 
                hora="Em andamento" 
                onIniciarAvaliacao={vi.fn()} 
            />
        );

        expect(screen.getByText('Sessão 2')).toBeInTheDocument();
        expect(screen.getByText('16/10/2026 · Em andamento')).toBeInTheDocument();
    });

    it('deve chamar onIniciarAvaliacao ao clicar no botão', () => {
        const mockOnClick = vi.fn();
        render(
            <SessaoHeader 
                titulo="Sessão" data="16/10" hora="10h" 
                onIniciarAvaliacao={mockOnClick} 
            />
        );

        const btn = screen.getByRole('button', { name: /iniciar avaliação/i });
        fireEvent.click(btn);

        expect(mockOnClick).toHaveBeenCalledTimes(1);
    });

    it('deve desativar o botão se a propriedade desabilitado for verdadeira', () => {
        render(
            <SessaoHeader 
                titulo="Sessão" data="16/10" hora="10h" 
                onIniciarAvaliacao={vi.fn()} desabilitado={true} 
            />
        );

        const btn = screen.getByRole('button', { name: /iniciar avaliação/i });
        expect(btn).toBeDisabled();
    });
});