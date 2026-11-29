import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import RubricaDialog from './RubricaDialog';

describe('RubricaDialog', () => {
    it('inicializa com rubricaAtual, permite editar os 5 níveis e salva fechando o diálogo', async () => {
        const user = userEvent.setup();
        const onSalvar = vi.fn();
        const onClose = vi.fn();

        render(
            <RubricaDialog
                open
                criterioNumero={2}
                criterioNome="Participação"
                rubricaAtual={{
                    p0: 'Ausente',
                    p25: 'Pouco',
                    p50: 'Regular',
                    p75: 'Bom',
                    p100: 'Excelente',
                }}
                onSalvar={onSalvar}
                onClose={onClose}
            />,
        );

        expect(screen.getByText('02 - Participação')).toBeInTheDocument();

        const inputs = screen.getAllByPlaceholderText('Descrição do nível esperado...');
        expect(inputs).toHaveLength(5);
        expect(inputs[0]).toHaveValue('Ausente');
        expect(inputs[4]).toHaveValue('Excelente');

        fireEvent.change(inputs[4], { target: { value: 'Excepcional' } });

        await user.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(onSalvar).toHaveBeenCalledWith({
            p0: 'Ausente',
            p25: 'Pouco',
            p50: 'Regular',
            p75: 'Bom',
            p100: 'Excepcional',
        });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('exibe título padrão "Critério" quando criterioNome está vazio e fecha ao cancelar', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();

        render(
            <RubricaDialog
                open
                criterioNumero={1}
                criterioNome=""
                onSalvar={vi.fn()}
                onClose={onClose}
            />,
        );

        expect(screen.getByText('01 - Critério')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Cancelar' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
