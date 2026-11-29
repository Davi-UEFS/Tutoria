import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PaginationComponent from './PaginationComponent';

describe('PaginationComponent', () => {
    it('não renderiza nada quando totalPaginas é 0 ou 1', () => {
        const { container, rerender } = render(
            <PaginationComponent paginaAtual={0} totalPaginas={1} onChange={vi.fn()} />,
        );
        expect(container).toBeEmptyDOMElement();

        rerender(<PaginationComponent paginaAtual={0} totalPaginas={0} onChange={vi.fn()} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('exibe página 1-based e emite índice 0-based no onChange ao trocar de página', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(<PaginationComponent paginaAtual={0} totalPaginas={4} onChange={onChange} />);

        expect(screen.getByRole('button', { name: 'page 1' })).toHaveAttribute('aria-current', 'page');

        await user.click(screen.getByRole('button', { name: 'Go to page 3' }));

        expect(onChange).toHaveBeenCalledWith(2);
    });
});
