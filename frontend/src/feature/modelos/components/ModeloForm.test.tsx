import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ModeloForm, { type ModeloFormData } from './ModeloForm';

const rubricaCompleta = {
    p0: 'N0',
    p25: 'N25',
    p50: 'N50',
    p75: 'N75',
    p100: 'N100',
};

const modeloValido: ModeloFormData = {
    nome: '  Modelo Algoritmos  ',
    codigoDisciplina: '  exa854  ',
    criterios: [
        {
            id: 'c1',
            nome: 'Participação',
            pesoPadrao: 40,
            descricao: 'Atuação nas discussões',
            rubrica: rubricaCompleta,
        },
        {
            id: 'c2',
            nome: 'Entrega',
            pesoPadrao: 60,
            descricao: 'Qualidade do trabalho',
            rubrica: rubricaCompleta,
        },
    ],
};

describe('ModeloForm', () => {
    it('valida campos obrigatórios quando submetido vazio', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<ModeloForm onSubmit={onSubmit} />);

        await user.click(screen.getByRole('button', { name: 'Cadastrar e continuar' }));

        expect(screen.getByText('O nome do modelo é obrigatório.')).toBeInTheDocument();
        expect(screen.getByText('O código da disciplina é obrigatório.')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Todos os critérios devem ter nome, descrição, peso e as cinco rubricas preenchidos.',
            ),
        ).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('bloqueia envio quando a soma dos pesos é diferente de 100%', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(
            <ModeloForm
                onSubmit={onSubmit}
                initialData={{
                    ...modeloValido,
                    criterios: [{ ...modeloValido.criterios[0], pesoPadrao: 70 }],
                }}
            />,
        );

        await user.click(screen.getByRole('button', { name: 'Cadastrar e continuar' }));

        expect(
            screen.getByText('A soma dos pesos dos critérios deve ser exatamente 100% (atual: 70%).'),
        ).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('normaliza nome e codigoDisciplina (trim e uppercase) ao submeter dados válidos', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();

        render(<ModeloForm initialData={modeloValido} onSubmit={onSubmit} />);

        expect(screen.getByText('Total: 100% / 100%')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Cadastrar e continuar' }));

        expect(onSubmit).toHaveBeenCalledWith({
            nome: 'Modelo Algoritmos',
            codigoDisciplina: 'EXA854',
            criterios: modeloValido.criterios,
        });
    });

    it('permite adicionar e excluir critério após confirmação no diálogo', async () => {
        const user = userEvent.setup();

        render(<ModeloForm initialData={modeloValido} onSubmit={vi.fn()} />);

        await user.click(screen.getByRole('button', { name: 'Adicionar Critério' }));
        expect(screen.getByText('03')).toBeInTheDocument();

        const botoesExcluir = screen.getAllByRole('button', { name: 'Excluir' });
        await user.click(botoesExcluir[2]);

        expect(screen.getByText('Confirmar exclusão')).toBeInTheDocument();
        const confirmar = screen.getAllByRole('button', { name: 'Excluir' }).at(-1)!;
        fireEvent.click(confirmar);

        expect(screen.queryByText('03')).not.toBeInTheDocument();
    });
});
