import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ProblemaDropdown } from './ProblemaDropdown';

describe('ProblemaDropdown', () => {
    const mockProblemas = [
        { id: '1', titulo: 'Problema de Matemática' },
        { id: '2', titulo: 'Problema de Física' }
    ];

    it('renderiza o placeholder inicialmente e permite selecionar uma opção', async () => {
        const onChangeMock = vi.fn();
        const user = userEvent.setup();

        render(
            <ProblemaDropdown 
                problemas={mockProblemas} 
                value="" 
                onChange={onChangeMock} 
            />
        );

        const select = screen.getByRole('combobox');
        expect(select).toHaveTextContent('Selecione um problema');

        await user.click(select);
        
        const option = screen.getByRole('option', { name: 'Problema de Física' });
        await user.click(option);

        expect(onChangeMock).toHaveBeenCalledWith('2');
    });
});