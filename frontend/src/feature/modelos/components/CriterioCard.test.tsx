import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import CriterioCard, { type CriterioFormState } from './CriterioCard';

const criterioSemRubrica: CriterioFormState = {
    id: 'c1',
    nome: 'Assiduidade',
    pesoPadrao: 50,
    descricao: 'Presença e pontualidade',
};

describe('CriterioCard', () => {
    it('exibe numeração com zero à esquerda, oculta Excluir quando há apenas 1 critério e mostra status Não definida', () => {
        render(
            <CriterioCard
                criterio={criterioSemRubrica}
                index={0}
                totalCriterios={1}
                onAtualizar={vi.fn()}
                onSolicitarExclusao={vi.fn()}
                onAbrirRubrica={vi.fn()}
            />,
        );

        expect(screen.getByText('01')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Adicionar rubricas' })).toBeInTheDocument();
        expect(screen.getByText('Não definida')).toBeInTheDocument();
    });

    it('exibe Excluir quando totalCriterios > 1, aceita apenas dígitos no peso e atualiza campos', async () => {
        const user = userEvent.setup();
        const onAtualizar = vi.fn();
        const onSolicitarExclusao = vi.fn();
        const onAbrirRubrica = vi.fn();

        render(
            <CriterioCard
                criterio={{
                    ...criterioSemRubrica,
                    rubrica: { p0: 'Zero', p25: '25', p50: '50', p75: '75', p100: 'Total' },
                }}
                index={1}
                totalCriterios={2}
                onAtualizar={onAtualizar}
                onSolicitarExclusao={onSolicitarExclusao}
                onAbrirRubrica={onAbrirRubrica}
            />,
        );

        expect(screen.getByText('02')).toBeInTheDocument();
        expect(screen.getByText('Definida')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Editar rubricas' })).toBeInTheDocument();

        const pesoInput = screen.getByTestId('peso-input-1');
        fireEvent.change(pesoInput, { target: { value: 'abc' } });
        expect(onAtualizar).not.toHaveBeenCalled();

        fireEvent.change(pesoInput, { target: { value: '75' } });
        expect(onAtualizar).toHaveBeenCalledWith('pesoPadrao', 75);

        fireEvent.change(pesoInput, { target: { value: '' } });
        expect(onAtualizar).toHaveBeenCalledWith('pesoPadrao', '');

        await user.click(screen.getByRole('button', { name: 'Excluir' }));
        expect(onSolicitarExclusao).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'Editar rubricas' }));
        expect(onAbrirRubrica).toHaveBeenCalledTimes(1);
    });
});
