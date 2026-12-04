import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import {
    AlunoChamadaCard,
    type AlunoChamada,
    type CargoDisponivel,
} from './AlunoChamadaCard';

vi.mock('./TagsAluno', () => ({
    TagsAluno: () => <div data-testid="tags-aluno-mock" />,
}));

const cargos: CargoDisponivel[] = [
    { id: null, nome: 'Nenhum' },
    { id: 'p-coord', nome: 'Coordenador' },
    { id: 'p-sec', nome: 'Secretário' },
];

const alunoPresente: AlunoChamada = {
    inscricaoAtiva: true,
    id: 'a1',
    participacaoId: 'part-1',
    nome: 'Lucas Mendes',
    presente: true,
    faltaJustificada: false,
    cargo: 'Coordenador',
    papelId: 'p-coord',
    tags: ['Participativo'],
};

describe('AlunoChamadaCard', () => {
    it('remove cargo ao marcar aluno presente como ausente', async () => {
        const user = userEvent.setup();
        const onUpdateAluno = vi.fn();

        renderWithQueryClient(
            <AlunoChamadaCard
                aluno={alunoPresente}
                cargosDisponiveis={cargos}
                papeisIndisponiveis={[]}
                onUpdateAluno={onUpdateAluno}
            />,
        );

        expect(screen.getByLabelText('Marcar falta como justificada')).toBeDisabled();

        const botaoPresenca = screen.getByRole('button', { name: 'Presente' });
        expect(botaoPresenca).toHaveAttribute('aria-pressed', 'true');
        await user.click(botaoPresenca);

        expect(onUpdateAluno).toHaveBeenCalledWith(
            expect.objectContaining({
                presente: false,
                faltaJustificada: false,
                cargo: 'Nenhum',
                papelId: null,
            }),
        );
    });

    it('permite selecionar cargo disponível e desabilita papéis já ocupados por outros alunos', async () => {
        const user = userEvent.setup();
        const onUpdateAluno = vi.fn();

        renderWithQueryClient(
            <AlunoChamadaCard
                aluno={{ ...alunoPresente, cargo: 'Nenhum', papelId: null }}
                cargosDisponiveis={cargos}
                papeisIndisponiveis={['p-coord']}
                onUpdateAluno={onUpdateAluno}
            />,
        );

        await user.click(screen.getByText(/Cargo:/i));

        expect(screen.getByRole('menuitem', { name: 'Coordenador' })).toHaveAttribute(
            'aria-disabled',
            'true',
        );

        await user.click(screen.getByRole('menuitem', { name: 'Secretário' }));

        expect(onUpdateAluno).toHaveBeenCalledWith(
            expect.objectContaining({
                cargo: 'Secretário',
                papelId: 'p-sec',
                presente: true,
                faltaJustificada: false,
            }),
        );
    });

    it('permite marcar falta justificada quando aluno está ausente e ativo', async () => {
        const user = userEvent.setup();
        const onUpdateAluno = vi.fn();

        renderWithQueryClient(
            <AlunoChamadaCard
                aluno={{ ...alunoPresente, presente: false, cargo: 'Nenhum', papelId: null }}
                cargosDisponiveis={cargos}
                papeisIndisponiveis={[]}
                onUpdateAluno={onUpdateAluno}
            />,
        );

        const checkbox = screen.getByLabelText('Marcar falta como justificada');
        expect(checkbox).toBeEnabled();

        await user.click(checkbox);

        expect(onUpdateAluno).toHaveBeenCalledWith(
            expect.objectContaining({ faltaJustificada: true }),
        );
    });

    it('bloqueia edição quando inscricaoAtiva é false (somente leitura)', () => {
        const onUpdateAluno = vi.fn();

        renderWithQueryClient(
            <AlunoChamadaCard
                aluno={{ ...alunoPresente, inscricaoAtiva: false, presente: false }}
                cargosDisponiveis={cargos}
                papeisIndisponiveis={[]}
                onUpdateAluno={onUpdateAluno}
            />,
        );

        expect(screen.getByText(/Este aluno já saiu da turma/i)).toBeInTheDocument();
        expect(screen.getByLabelText('Marcar falta como justificada')).toBeDisabled();

        expect(screen.getByRole('button', { name: 'Ausente' })).toBeDisabled();
        expect(onUpdateAluno).not.toHaveBeenCalled();
    });
});
