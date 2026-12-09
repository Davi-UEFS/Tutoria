import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DadosDesempenho } from '../../../shared/services/desempenhoService';
import ResultadosAlunoDialog from './ResultadosAlunoDialog';

const dadosBase: DadosDesempenho = {
    turma: {
        id: 't1',
        nome: 'Turma PBL 2026',
        nomeDisciplina: 'EXA854',
        professorNome: 'Prof. Helena',
        codigoConvite: 'ABC',
        dataInicioPeriodo: '2026-03-01',
        dataFimPeriodo: '2026-07-01',
        cargaHoraria: 60,
        ativa: true,
        bloqueada: false,
        pesoTutor: 60,
        pesoAutovaliacao: 20,
        pesoAvaliacaoPares: 20,
        autoavaliacao: true,
        avaliacaoPares: true,
        criacao: '2026-03-01',
    },
    problemas: [
        { problema: { id: 'p1', titulo: 'Problema 1', dataInicio: '2026-03-01', dataFim: '2026-03-20' }, nota: 8.5, erro: false },
        { problema: { id: 'p2', titulo: 'Problema 2', dataInicio: '2026-04-01', dataFim: '2026-04-20' }, nota: null, erro: false },
        { problema: { id: 'p3', titulo: 'Problema 3', dataInicio: '2026-05-01', dataFim: '2026-05-20' }, nota: null, erro: true },
    ],
    frequencia: {
        resumo: {
            totalSessoes: 2,
            presencas: 1,
            faltas: 1,
            faltasJustificadas: 1,
            percentualFrequencia: 50,
        },
        historico: [
            {
                sessaoId: 's1',
                problemaId: 'p1',
                problemaNome: 'Problema 1',
                sessaoData: '2026-03-10',
                horarioChamada: '2026-03-10T13:00:00Z',
                presente: true,
                faltaJustificada: false,
            },
            {
                sessaoId: 's2',
                problemaId: 'p1',
                problemaNome: 'Problema 1',
                sessaoData: '2026-03-17',
                horarioChamada: '2026-03-17T13:00:00Z',
                presente: false,
                faltaJustificada: true,
            },
        ],
    },
    erroFrequencia: false,
    sessoes: [
        {
            sessao: {
                id: 's1',
                problemaId: 'p1',
                dataPlanejada: '2026-03-10',
                status: 'CONCLUIDA',
                autoavaliacao: true,
                avaliacaoPares: true,
            },
            problema: 'Problema 1',
            feedback: {
                presente: true,
                faltaJustificada: false,
                notaSessaoFinal: 8.5,
                feedbackIndividual: 'Boa argumentação na sessão.',
                tutorFotoPerfilUrl: null,
            },
            erro: false,
            semParticipacao: false,
            nota: {
                sessaoId: 's1',
                problemaId: 'p1',
                sessaoData: '2026-03-10',
                notaFinal: 8.5,
                notaTutor: 8,
                notaAuto: 9,
                notaPares: null,
                pesoNotaTutor: 60,
                pesoNotaAutoavaliacao: 20,
                pesoNotaAvaliacaoPares: 20,
            },
            erroNota: false,
        },
    ],
};

describe('ResultadosAlunoDialog', () => {
    it('navega pelas 4 abas exibindo notas por problema, frequência, feedbacks e notas por sessão', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();

        render(<ResultadosAlunoDialog dados={dadosBase} onClose={onClose} />);

        // Aba 0: Notas por problema
        expect(screen.getByText('Nota: 8,5 / 10')).toBeInTheDocument();
        expect(screen.getByText('Nota ainda não disponível.')).toBeInTheDocument();
        expect(screen.getByText('Não foi possível consultar esta nota.')).toBeInTheDocument();

        // Aba 1: Frequência
        await user.click(screen.getByRole('tab', { name: 'Frequência' }));
        expect(screen.getByText('Frequência: 50%')).toBeInTheDocument();
        expect(screen.getByText('Presente')).toBeInTheDocument();
        expect(screen.getByText('Falta justificada')).toBeInTheDocument();

        // Aba 2: Feedbacks (abre modal de feedback individual)
        await user.click(screen.getByRole('tab', { name: 'Feedbacks' }));
        await user.click(screen.getByRole('button', { name: 'Ler feedback do tutor' }));
        expect(screen.getByText('Boa argumentação na sessão.')).toBeInTheDocument();
        const botoesFechar = screen.getAllByRole('button', { name: 'Fechar' });
        await user.click(botoesFechar[botoesFechar.length - 1]);

        // Aba 3: Notas por sessão (aguarda saída do diálogo interno remover aria-hidden)
        await user.click(await screen.findByRole('tab', { name: 'Notas por sessão' }));
        expect(screen.getByText('8,5')).toBeInTheDocument();
        expect(screen.getByText('—')).toBeInTheDocument();
    });

    it('exibe alerta de erro na aba Frequência quando erroFrequencia é true', async () => {
        const user = userEvent.setup();

        render(
            <ResultadosAlunoDialog
                dados={{ ...dadosBase, frequencia: null, erroFrequencia: true }}
                onClose={vi.fn()}
            />,
        );

        await user.click(screen.getByRole('tab', { name: 'Frequência' }));
        expect(screen.getByRole('alert')).toHaveTextContent(
            /Não foi possível consultar a frequência/i,
        );
    });
});
