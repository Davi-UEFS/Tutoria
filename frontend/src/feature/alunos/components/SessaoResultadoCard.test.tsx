import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Sessao } from '../../../shared/services/sessaoService';
import SessaoResultadoCard from './SessaoResultadoCard';

const sessaoConcluida: Sessao = {
    id: 's1',
    problemaId: 'p1',
    dataPlanejada: '2026-04-15',
    status: 'CONCLUIDA',
    autoavaliacao: true,
    avaliacaoPares: true,
};

describe('SessaoResultadoCard', () => {
    it('exibe presença, nota formatada e botão de feedback quando disponível', async () => {
        const user = userEvent.setup();
        const onVerFeedback = vi.fn();

        render(
            <SessaoResultadoCard
                sessao={sessaoConcluida}
                titulo="Sessão 01"
                nomeProblema="Problema 1"
                resultado={{
                    presente: true,
                    faltaJustificada: false,
                    notaSessaoFinal: 8.75,
                    feedbackIndividual: 'Excelente síntese',
                    tutorFotoPerfilUrl: null,
                }}
                onVerFeedback={onVerFeedback}
            />,
        );

        expect(screen.getByText('Sessão 01')).toBeInTheDocument();
        expect(screen.getByText('Concluída')).toBeInTheDocument();
        expect(screen.getByText('Presente')).toBeInTheDocument();
        expect(screen.getByText('Nota: 8,75')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Ver feedback do tutor' }));
        expect(onVerFeedback).toHaveBeenCalledTimes(1);
    });

    it('exibe "Avaliação pendente" para aluno presente sem nota lançada', () => {
        render(
            <SessaoResultadoCard
                sessao={sessaoConcluida}
                titulo="Sessão 02"
                nomeProblema="Problema 1"
                resultado={{
                    presente: true,
                    faltaJustificada: false,
                    notaSessaoFinal: null,
                    feedbackIndividual: null,
                    tutorFotoPerfilUrl: null,
                }}
            />,
        );

        expect(screen.getByText('Presente')).toBeInTheDocument();
        expect(screen.getByText('Avaliação pendente')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Ver feedback/i })).not.toBeInTheDocument();
    });

    it('exibe "Falta justificada" e "Fora da média" para ausência justificada', () => {
        render(
            <SessaoResultadoCard
                sessao={sessaoConcluida}
                titulo="Sessão 03"
                nomeProblema="Problema 1"
                resultado={{
                    presente: false,
                    faltaJustificada: true,
                    notaSessaoFinal: null,
                    feedbackIndividual: null,
                    tutorFotoPerfilUrl: null,
                }}
            />,
        );

        expect(screen.getByText('Falta justificada')).toBeInTheDocument();
        expect(screen.getByText('Fora da média')).toBeInTheDocument();
    });

    it('exibe aviso quando sessão está concluída mas resultado não foi carregado', () => {
        render(
            <SessaoResultadoCard
                sessao={{ ...sessaoConcluida, dataPlanejada: 'invalida' }}
                titulo="Sessão 04"
                nomeProblema="Problema 1"
            />,
        );

        expect(screen.getByRole('status')).toHaveTextContent(
            'Não foi possível consultar o resultado desta sessão.',
        );
        expect(screen.getByLabelText('Data não informada')).toBeInTheDocument();
    });

    it('não exibe bloco de resultado quando sessão ainda está planejada', () => {
        render(
            <SessaoResultadoCard
                sessao={{ ...sessaoConcluida, status: 'PLANEJADA' }}
                titulo="Sessão 05"
                nomeProblema="Problema 2"
            />,
        );

        expect(screen.getByText('Planejada')).toBeInTheDocument();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
});
