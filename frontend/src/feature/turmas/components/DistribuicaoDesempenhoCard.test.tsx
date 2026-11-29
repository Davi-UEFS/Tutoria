import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import DistribuicaoDesempenhoCard from './DistribuicaoDesempenhoCard';

describe('DistribuicaoDesempenhoCard', () => {
    it('calcula percentuais corretamente por faixa de desempenho', () => {
        render(
            <DistribuicaoDesempenhoCard
                distribuicao={{ totalAlunos: 4, altaQtd: 1, mediaQtd: 2, baixaQtd: 1 }}
            />,
        );

        expect(screen.getByText('4 alunos')).toBeInTheDocument();
        expect(
            screen.getByRole('img', { name: '≥ 8,5: 25%, 7,0 – 8,4: 50%, < 7,0: 25%' }),
        ).toBeInTheDocument();
    });

    it('usa singular para 1 aluno e retorna 0% sem NaN quando totalAlunos é 0', () => {
        const { rerender } = render(
            <DistribuicaoDesempenhoCard
                distribuicao={{ totalAlunos: 1, altaQtd: 1, mediaQtd: 0, baixaQtd: 0 }}
            />,
        );
        expect(screen.getByText('1 aluno')).toBeInTheDocument();

        rerender(
            <DistribuicaoDesempenhoCard
                distribuicao={{ totalAlunos: 0, altaQtd: 0, mediaQtd: 0, baixaQtd: 0 }}
            />,
        );
        expect(screen.getByText('0 alunos')).toBeInTheDocument();
        expect(
            screen.getByRole('img', { name: '≥ 8,5: 0%, 7,0 – 8,4: 0%, < 7,0: 0%' }),
        ).toBeInTheDocument();
    });
});
