import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { SessaoCard } from './SessaoCard';

describe('SessaoCard', () => {
    const mockSessao = {
        id: 'sessao-1',
        data: '2023-11-25T12:00:00'
    };

    it('renderiza o card de sessão com data formatada', () => {
        render(<SessaoCard sessao={mockSessao} numeroSessao={3} />);

        expect(screen.getByText('Sessão 3')).toBeInTheDocument();
        // 25 de Novembro (NOV)
        expect(screen.getByText('25')).toBeInTheDocument();
        expect(screen.getByText(/nov/i)).toBeInTheDocument();
    });

    it('chama onDetails ao clicar no botão Detalhe', async () => {
        const handleDetails = vi.fn();
        const user = userEvent.setup();
        
        render(<SessaoCard sessao={mockSessao} onDetails={handleDetails} />);
        
        const btnDetalhes = screen.getByRole('button', { name: /detalhe/i });
        await user.click(btnDetalhes);
        
        expect(handleDetails).toHaveBeenCalledWith('sessao-1');
    });
});