import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AlunoTurmaResponse } from '../services/inscricaoService';
import AlunoCard from './AlunoCard';

const alunoAtivo: AlunoTurmaResponse = {
    id: 'a1',
    nome: 'Carlos Eduardo',
    matricula: '20261234',
    fotoPerfilUrl: null,
    inscricaoAtiva: true,
};

describe('AlunoCard', () => {
    it('renderiza dados do aluno, funções, presença e dispara abrirDetalhes', async () => {
        const user = userEvent.setup();
        const abrirDetalhes = vi.fn();

        render(
            <AlunoCard
                aluno={alunoAtivo}
                mostraMatricula
                contarPapeisDoAluno={() => ['Coordenador (2x)', 'Secretário (1x)']}
                taxaFrequencia={() => 85}
                abrirDetalhes={abrirDetalhes}
            />,
        );

        expect(screen.getByText('Carlos Eduardo')).toBeInTheDocument();
        expect(screen.getByText('20261234')).toBeInTheDocument();
        expect(screen.getByText('Coordenador (2x)')).toBeInTheDocument();
        expect(screen.getByText('Secretário (1x)')).toBeInTheDocument();
        expect(screen.getByText('85%')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Detalhes/i }));
        expect(abrirDetalhes).toHaveBeenCalledWith(alunoAtivo);
    });

    it('exibe fallbacks de matrícula, funções vazias e presença nula', () => {
        render(
            <AlunoCard
                aluno={{ ...alunoAtivo, matricula: null }}
                mostraMatricula
                contarPapeisDoAluno={() => []}
                taxaFrequencia={() => null}
            />,
        );

        expect(screen.getByText('Matrícula não informada')).toBeInTheDocument();
        expect(screen.getByText('Funções: —')).toBeInTheDocument();
        expect(screen.getByText(/Presença:/)).toHaveTextContent('Presença: —');
    });

    it('exibe estados de carregamento e erro do resumo', () => {
        const { rerender } = render(
            <AlunoCard
                aluno={alunoAtivo}
                carregandoResumo
                contarPapeisDoAluno={() => []}
            />,
        );

        expect(screen.getByText('Carregando frequência e funções...')).toBeInTheDocument();

        rerender(
            <AlunoCard
                aluno={alunoAtivo}
                erroResumo="Falha na API"
                contarPapeisDoAluno={() => []}
            />,
        );

        expect(screen.getByRole('alert')).toHaveTextContent(
            'Não foi possível carregar frequência e funções.',
        );
    });

    it('permite remover aluno ativo via menu de opções', async () => {
        const user = userEvent.setup();
        const removerAluno = vi.fn();

        render(<AlunoCard aluno={alunoAtivo} removerAluno={removerAluno} />);

        await user.click(screen.getByRole('button', { name: 'Opções de Carlos Eduardo' }));
        await user.click(screen.getByRole('menuitem', { name: 'Remover da turma' }));

        expect(removerAluno).toHaveBeenCalledWith(alunoAtivo);
    });

    it('exibe chip "Saiu" e oculta menu de remoção quando inscricaoAtiva é false', () => {
        render(
            <AlunoCard
                aluno={{ ...alunoAtivo, inscricaoAtiva: false }}
                removerAluno={vi.fn()}
            />,
        );

        expect(screen.getByText('Saiu')).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: /Opções de/i }),
        ).not.toBeInTheDocument();
    });
});
