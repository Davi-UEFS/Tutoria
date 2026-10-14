import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { SessaoStatusSelect } from './SessaoStatusSelect';

describe('SessaoStatusSelect', () => {
    it('renderiza o status recebido e emite a mudança ao selecionar um novo', async () => {
        const onChangeMock = vi.fn();
        const user = userEvent.setup();

        render(
            <SessaoStatusSelect 
                status="PLANEJADA" 
                onChange={onChangeMock} 
            />
        );

        const select = screen.getByRole('combobox');
        expect(select).toHaveTextContent('Planejada');

        await user.click(select);
        
        const option = screen.getByRole('option', { name: 'Concluída' });
        await user.click(option);

        expect(onChangeMock).toHaveBeenCalledWith('CONCLUIDA');
    });
});