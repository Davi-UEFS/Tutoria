import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ProblemaDropdown } from './ProblemaDropdown';

describe('ProblemaDropdown Component', () => {
    const mockProblemas = [
        { id: 'p1', titulo: 'Problema 1: Introdução' },
        { id: 'p2', titulo: 'Problema 2: Avançado' }
    ];

    it('deve exibir o placeholder quando nenhum valor está selecionado', () => {
        render(<ProblemaDropdown problemas={mockProblemas} value="" onChange={vi.fn()} placeholder="Escolha algo" />);
        expect(screen.getByText('Escolha algo')).toBeInTheDocument();
    });

    it('deve chamar onChange ao selecionar uma opção', () => {
        const mockOnChange = vi.fn();
        render(<ProblemaDropdown problemas={mockProblemas} value="" onChange={mockOnChange} />);

        // Abre o dropdown (MUI usa combobox para o Select)
        const select = screen.getByRole('combobox');
        fireEvent.mouseDown(select);

        // Busca e clica na opção do menu
        const listbox = within(screen.getByRole('listbox'));
        fireEvent.click(listbox.getByText('Problema 1: Introdução'));

        expect(mockOnChange).toHaveBeenCalledWith('p1');
    });
});