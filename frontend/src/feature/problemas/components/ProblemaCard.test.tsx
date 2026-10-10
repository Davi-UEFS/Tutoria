import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ProblemaCard } from './ProblemaCard';

describe('ProblemaCard', () => {
    const mockData = {
        id: '123',
        titulo: 'Problema de Teste',
        dataInicio: '2023-10-01',
        dataFim: '2023-10-15'
    };

    it('renderiza os dados do problema corretamente', () => {
        render(<ProblemaCard data={mockData} />);

        expect(screen.getByText('Problema de Teste')).toBeInTheDocument();
        expect(screen.getByText('2023-10-01')).toBeInTheDocument();
        expect(screen.getByText('2023-10-15')).toBeInTheDocument();
    });

    it('chama onDetails ao clicar em Ver detalhes', async () => {
        const handleDetails = vi.fn();
        const user = userEvent.setup();
        
        render(<ProblemaCard data={mockData} onDetails={handleDetails} />);
        
        const btnDetalhes = screen.getByRole('button', { name: /ver detalhes/i });
        await user.click(btnDetalhes);
        
        expect(handleDetails).toHaveBeenCalledWith('123');
    });

    it('chama onDelete ao clicar no botão de exclusão', async () => {
        const handleDelete = vi.fn();
        const user = userEvent.setup();
        
        render(<ProblemaCard data={mockData} onDelete={handleDelete} />);
        
        // O botão não tem texto, apenas o ícone, mas testamos pelo clique no botão geral que o envolve
        // Como não há aria-label, buscamos pelo id configurado no componente
        const btnDelete = document.getElementById('delete-problem-button');
        if (btnDelete) {
            await user.click(btnDelete);
        }
        
        expect(handleDelete).toHaveBeenCalledWith('123');
    });
});