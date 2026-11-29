import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import StatusBadge from './StatusBadge';

describe('StatusBadge', () => {
    it.each([true, 'definida', 'ativo'] as const)(
        'exibe texto padrão "Definida" para status positivo %s',
        (status) => {
            render(<StatusBadge status={status} />);
            expect(screen.getByText('Definida')).toBeInTheDocument();
        },
    );

    it.each([false, 'nao-definida', 'inativo', 'finalizado'] as const)(
        'exibe texto padrão "Não definida" para status negativo %s',
        (status) => {
            render(<StatusBadge status={status} />);
            expect(screen.getByText('Não definida')).toBeInTheDocument();
        },
    );

    it('prioriza label customizado quando fornecido', () => {
        render(<StatusBadge status="finalizado" label="Finalizado" />);
        expect(screen.getByText('Finalizado')).toBeInTheDocument();
        expect(screen.queryByText('Não definida')).not.toBeInTheDocument();
    });
});
