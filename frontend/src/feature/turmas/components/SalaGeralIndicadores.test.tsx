import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { MetricasSala } from '../types/salaGeral';
import SalaGeralIndicadores from './SalaGeralIndicadores';

const metricasCompletas: MetricasSala = {
    mediaTurma: 8.35,
    presenca: 92,
    coberturaAvaliacao: 88,
    faltasJustificadas: 1,
    faltasNaoJustificadas: 2,
    sessoesConcluidas: 3,
    sessoesPlanejadas: 2,
    sessoesTotais: 5,
    alunos: 12,
    evolucao: [
        { problemaId: 'p1', rotulo: 'Problema 1', sessoesComNota: 1, nota: 7.5 },
        { problemaId: 'p2', rotulo: 'Problema 2', sessoesComNota: 2, nota: 8.8 },
    ],
    evolucaoPorSessao: [
        { sessaoId: 's1', dataPlanejada: '2026-04-01', problemaTitulo: 'Problema 1', nota: 7.5, alunosComNota: 10 },
    ],
    mediasPorAluno: [9.0, 8.5, 7.8, 6.2],
    criterios: [
        { criterioModeloId: 'c1', nome: 'Assiduidade', mediaPercentual: 72, avaliacoes: 1 },
        { criterioModeloId: 'c2', nome: 'Participação', mediaPercentual: 85, avaliacoes: 4 },
        { criterioModeloId: 'c3', nome: 'Síntese', mediaPercentual: 88, avaliacoes: 4 },
        { criterioModeloId: 'c4', nome: 'Comunicação', mediaPercentual: 90, avaliacoes: 4 },
        { criterioModeloId: 'c5', nome: 'Critério Extra Ignorado', mediaPercentual: 95, avaliacoes: 4 },
    ],
};

describe('SalaGeralIndicadores', () => {
    it('mantém a legenda do gráfico recolhida até o tutor solicitar', async () => {
        const user = userEvent.setup();
        render(<SalaGeralIndicadores metricas={metricasCompletas} />);

        expect(screen.queryByRole('list', { name: 'problemas exibidos no gráfico' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Ver legenda' }));

        expect(screen.getByRole('list', { name: 'problemas exibidos no gráfico' })).toBeInTheDocument();
        expect(screen.getByText('Problema 1')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ocultar legenda' })).toHaveAttribute('aria-expanded', 'true');

        await user.click(screen.getByRole('button', { name: 'Ocultar legenda' }));

        expect(screen.queryByRole('list', { name: 'problemas exibidos no gráfico' })).not.toBeInTheDocument();
    });

    it('exibe indicadores consolidados, faixas de distribuição, até 4 critérios e alerta de resumo', () => {
        render(<SalaGeralIndicadores metricas={metricasCompletas} />);

        expect(screen.getByText('8,35')).toBeInTheDocument();
        expect(screen.getByText('92%')).toBeInTheDocument();
        expect(screen.getByText('3')).toBeInTheDocument();
        expect(screen.getByText('12')).toBeInTheDocument();

        // Critérios limitados aos 4 primeiros
        expect(screen.getByText('Assiduidade')).toBeInTheDocument();
        expect(screen.getByText('1 avaliação')).toBeInTheDocument();
        expect(screen.getByText('Comunicação')).toBeInTheDocument();
        expect(screen.queryByText('Critério Extra Ignorado')).not.toBeInTheDocument();

        // Alerta de resumo de faltas e cobertura
        expect(screen.getByRole('alert')).toHaveTextContent(
            '3 concluídas · 2 planejadas. Avaliações registradas em 88% das presenças. 2 faltas sem justificativa e 1 justificada.',
        );
    });

    it('exibe placeholders e mensagens vazias quando não há sessões nem avaliações', () => {
        render(
            <SalaGeralIndicadores
                metricas={{
                    mediaTurma: null,
                    presenca: null,
                    coberturaAvaliacao: null,
                    faltasJustificadas: 0,
                    faltasNaoJustificadas: 0,
                    sessoesConcluidas: 0,
                    sessoesPlanejadas: 0,
                    sessoesTotais: 0,
                    alunos: 0,
                    evolucao: [],
                    mediasPorAluno: [],
                    criterios: [],
                }}
            />,
        );

        expect(screen.getAllByText('—')).toHaveLength(2);
        expect(
            screen.getByText('Ainda não há avaliações concluídas para comparar os problemas.'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('A distribuição aparecerá após as primeiras avaliações.'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Ainda não há notas de critérios disponíveis.'),
        ).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent(
            'Ainda não há sessões cadastradas nesta turma.',
        );
    });
});
