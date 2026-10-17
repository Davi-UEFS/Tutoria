import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SessaoStatusSelect } from './SessaoStatusSelect';

describe('SessaoStatusSelect Component', () => {
    it('deve exibir o status atual selecionado', () => {
        render(<SessaoStatusSelect status="EM_ANDAMENTO" onChange={vi.fn()} />);
        // O MUI renderiza o valor textual no combobox
        expect(screen.getByRole('combobox')).toHaveTextContent('Em andamento');
    });

    it('deve chamar a função onChange com o novo status', () => {
        const mockOnChange = vi.fn();
        render(<SessaoStatusSelect status="PLANEJADA" onChange={mockOnChange} />);

        fireEvent.mouseDown(screen.getByRole('combobox'));
        const listbox = within(screen.getByRole('listbox'));
        
        fireEvent.click(listbox.getByText('Concluída'));

        expect(mockOnChange).toHaveBeenCalledWith('CONCLUIDA');
    });
});