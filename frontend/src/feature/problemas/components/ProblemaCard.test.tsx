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
        // Alterado de 'data' para 'problema' e mockando as novas props de contagem
        render(<ProblemaCard problema={mockData} sessoesConcluidas={1} sessoesTotais={3} />);

        expect(screen.getByText('Problema de Teste')).toBeInTheDocument();
        expect(screen.getByText('01/10/2023 – 15/10/2023')).toBeInTheDocument();
        expect(screen.getByText('1/3 sessões concluídas')).toBeInTheDocument();
    });

    it('chama onDetails ao clicar em Ver detalhes', async () => {
        const handleDetails = vi.fn();
        const user = userEvent.setup();
        
        // Alterado de 'data' para 'problema'
        render(<ProblemaCard problema={mockData} onDetails={handleDetails} />);
        
        const btnDetalhes = screen.getByRole('button', { name: /ver detalhes/i });
        await user.click(btnDetalhes);
        
        expect(handleDetails).toHaveBeenCalledWith('123');
    });

    it('chama onDelete ao clicar no botão de exclusão', async () => {
        const handleDelete = vi.fn();
        const user = userEvent.setup();
        
        render(<ProblemaCard problema={mockData} onDelete={handleDelete} />);

        await user.click(screen.getByRole('button', { name: 'Abrir ações' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Excluir problema' }));

        expect(handleDelete).toHaveBeenCalledWith('123');
    });

    it('chama onEdit pelo menu de ações do problema', async () => {
        const handleEdit = vi.fn();
        const user = userEvent.setup();

        render(<ProblemaCard problema={mockData} onEdit={handleEdit} />);

        await user.click(screen.getByRole('button', { name: 'Abrir ações' }));
        await user.click(await screen.findByRole('menuitem', { name: 'Editar problema' }));

        expect(handleEdit).toHaveBeenCalledWith('123');
    });
});