import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SessaoTabs } from './SessaoTabs';

describe('SessaoTabs', () => {
    it('renderiza as 5 abas da sala e dispara onChange com o índice selecionado', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(<SessaoTabs value={2} onChange={onChange} />);

        expect(screen.getByRole('tab', { name: 'Geral' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Sessões' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Sessão Atual' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('tab', { name: 'Problema' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Turma' })).toBeInTheDocument();

        await user.click(screen.getByRole('tab', { name: 'Turma' }));
        expect(onChange).toHaveBeenCalledWith(expect.anything(), 4);
    });
});
