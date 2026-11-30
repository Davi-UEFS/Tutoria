import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import EvolucaoPorProblemaCard from './EvolucaoPorProblemaCard';

describe('EvolucaoPorProblemaCard', () => {
    it('exibe estado vazio quando nenhum ponto corresponde à ordem dos problemas', () => {
        render(
            <EvolucaoPorProblemaCard
                ordemProblemas={['P1', 'P2']}
                pontos={[{ problemaId: 'x', rotulo: 'Fora', nota: 8, sessoesComNota: 1 }]}
            />,
        );

        expect(screen.getByText('Ainda não há notas por problema.')).toBeInTheDocument();
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    it('ordena pontos conforme ordemProblemas e exibe evolução positiva e negativa', () => {
        const { rerender } = render(
            <EvolucaoPorProblemaCard
                ordemProblemas={['P1', 'P2', 'P3']}
                pontos={[
                    { problemaId: 'p3', rotulo: 'P3', nota: 8.5, sessoesComNota: 2 },
                    { problemaId: 'p1', rotulo: 'P1', nota: 7.0, sessoesComNota: 2 },
                ]}
            />,
        );

        expect(screen.getByText('+1,5 pts evolução')).toBeInTheDocument();
        expect(
            screen.getByRole('img', { name: 'Evolução das notas: P1 7,0, P3 8,5' }),
        ).toBeInTheDocument();

        rerender(
            <EvolucaoPorProblemaCard
                ordemProblemas={['P1', 'P2']}
                pontos={[
                    { problemaId: 'p1', rotulo: 'P1', nota: 9.0, sessoesComNota: 1 },
                    { problemaId: 'p2', rotulo: 'P2', nota: 7.5, sessoesComNota: 1 },
                ]}
            />,
        );

        expect(screen.getByText('−1,5 pts evolução')).toBeInTheDocument();
    });
});
