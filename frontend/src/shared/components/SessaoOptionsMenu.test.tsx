import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SessaoOptionsMenu } from './SessaoOptionsMenu';

describe('SessaoOptionsMenu', () => {
    it('abre menu e executa callbacks de edição e exclusão com rótulos padrão', async () => {
        const user = userEvent.setup();
        const onEdit = vi.fn();
        const onDelete = vi.fn();

        render(<SessaoOptionsMenu onEdit={onEdit} onDelete={onDelete} />);

        await user.click(screen.getByRole('button', { name: 'Abrir ações' }));
        await user.click(screen.getByRole('menuitem', { name: 'Editar sessão' }));
        expect(onEdit).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'Abrir ações' }));
        await user.click(screen.getByRole('menuitem', { name: 'Arquivar sessão' }));
        expect(onDelete).toHaveBeenCalledTimes(1);
    });

    it('renderiza apenas as ações fornecidas com rótulos customizados', async () => {
        const user = userEvent.setup();

        render(
            <SessaoOptionsMenu
                onDelete={vi.fn()}
                deleteLabel="Remover item"
            />,
        );

        await user.click(screen.getByRole('button', { name: 'Abrir ações' }));

        expect(screen.queryByRole('menuitem', { name: /Editar/i })).not.toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Remover item' })).toBeInTheDocument();
    });
});
