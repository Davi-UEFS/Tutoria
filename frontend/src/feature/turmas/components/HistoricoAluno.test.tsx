import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AlunoTurmaResponse } from '../../../shared/services/inscricaoService';
import type { Sessao } from '../../../shared/services/sessaoService';
import HistoricoAluno, { type GrupoHistoricoAluno } from './HistoricoAluno';

const aluno: AlunoTurmaResponse = {
    id: 'a1',
    nome: 'Beatriz Costa',
    matricula: '20260101',
    fotoPerfilUrl: null,
    inscricaoAtiva: true,
};

const sessoes: Sessao[] = [
    { id: 's1', problemaId: 'p1', dataPlanejada: '2026-04-01', status: 'CONCLUIDA', autoavaliacao: false, avaliacaoPares: false, modeloAvaliacao: 'RUBRICAS' },
    { id: 's2', problemaId: 'p1', dataPlanejada: '2026-04-08', status: 'CONCLUIDA', autoavaliacao: false, avaliacaoPares: false, modeloAvaliacao: 'RUBRICAS' },
];

const grupos: GrupoHistoricoAluno[] = [
    {
        problemaId: 'p1',
        nome: 'Problema 1',
        mediaFinal: 8.5,
        sessoes: [
            {
                sessao: sessoes[0],
                participacao: {
                    inscricaoAtiva: true,
                    alunoId: 'a1',
                    nome: 'Beatriz Costa',
                    matricula: '20260101',
                    presente: true,
                    faltaJustificada: false,
                    papelNome: 'Coordenador',
                    observacaoIndividual: 'Boa condução',
                },
                notaConsolidada: {
                    sessaoId: 's1',
                    problemaId: 'p1',
                    problemaNome: 'Problema 1',
                    sessaoData: '2026-04-01',
                    notaFinal: 8.5,
                    notaTutor: 8,
                    notaAuto: null,
                    notaPares: null,
                    pesoNotaTutor: 100,
                    pesoNotaAutoavaliacao: 0,
                    pesoNotaAvaliacaoPares: 0,
                    notaTutorComPapel: 8.5,
                },
                avaliacao: {
                    sessaoId: 's1',
                    alunoId: 'a1',
                    presente: true,
                    itens: [{ criterioModeloId: 'c1', nivelOrdem: 4, percentual: 100, pesoCriterioMomento: 100, valorCalculado: 8 }],
                    notaTutorSessao: 8,
                    papelNome: 'Coordenador',
                    notaFixaPapel: null,
                    notaComPapel: 8.5,
                    notaSessaoFinal: 8.5,
                    bonusPapelMaximo: 1,
                    nivelAvaliacaoPapel: 2,
                    percentualAvaliacaoPapel: 50,
                    descricaoAvaliacaoPapel: 'Bom',
                    bonusPapel: 0.5,
                    rubricasPapel: [],
                },
                carregandoAvaliacao: false,
                erroAvaliacao: false,
            },
            {
                sessao: sessoes[1],
                participacao: {
                    inscricaoAtiva: true,
                    alunoId: 'a1',
                    nome: 'Beatriz Costa',
                    matricula: '20260101',
                    presente: false,
                    faltaJustificada: true,
                },
                notaConsolidada: {
                    sessaoId: 's2',
                    problemaId: 'p1',
                    problemaNome: 'Problema 1',
                    sessaoData: '2026-04-08',
                    notaFinal: null,
                    notaTutor: null,
                    notaAuto: null,
                    notaPares: null,
                    pesoNotaTutor: 100,
                    pesoNotaAutoavaliacao: 0,
                    pesoNotaAvaliacaoPares: 0,
                    notaTutorComPapel: null,
                },
                avaliacao: null,
                carregandoAvaliacao: false,
                erroAvaliacao: false,
            },
        ],
    },
];

describe('HistoricoAluno', () => {
    it('renderiza estados de carregamento, erro e lista vazia', () => {
        const { rerender } = render(
            <HistoricoAluno
                aluno={aluno}
                frequencia={null}
                media={null}
                todasSessoes={[]}
                grupos={[]}
                criterios={[]}
                carregando
                erro=""
                onEditar={vi.fn()}
            />,
        );

        expect(screen.getByLabelText('Carregando histórico')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Editar Notas' })).toBeDisabled();

        rerender(
            <HistoricoAluno
                aluno={aluno}
                frequencia={null}
                media={null}
                todasSessoes={[]}
                grupos={[]}
                criterios={[]}
                carregando={false}
                erro="Falha ao carregar histórico."
                onEditar={vi.fn()}
            />,
        );
        expect(screen.getByRole('alert')).toHaveTextContent('Falha ao carregar histórico.');

        rerender(
            <HistoricoAluno
                aluno={aluno}
                frequencia={null}
                media={null}
                todasSessoes={[]}
                grupos={[]}
                criterios={[]}
                carregando={false}
                erro=""
                onEditar={vi.fn()}
            />,
        );
        expect(
            screen.getByText(/Ainda não há sessões concluídas com participação registrada/i),
        ).toBeInTheDocument();
    });

    it('exibe desempenho por problema, falta justificada desconsiderada e permite editar sessão presente', async () => {
        const user = userEvent.setup();
        const onEditar = vi.fn();

        render(
            <HistoricoAluno
                aluno={aluno}
                frequencia={50}
                media={8.5}
                todasSessoes={sessoes}
                grupos={grupos}
                criterios={[{ criterioModeloId: 'c1', nome: 'Participação', descricao: '', peso: 100, rubricas: [] }]}
                carregando={false}
                erro=""
                onEditar={onEditar}
            />,
        );

        expect(screen.getByText('Freq. 50%')).toBeInTheDocument();
        expect(screen.getByText('Sessão 01')).toBeInTheDocument();
        expect(screen.getByText('Sessão 02')).toBeInTheDocument();
        expect(screen.getByText('Nota desconsiderada')).toBeInTheDocument();
        expect(screen.getByText('Participação: 8,00')).toBeInTheDocument();
        expect(screen.getByText(/Bônus obtido: \+0,50 de 1,00 possível/)).toBeInTheDocument();

        const botoesEditarSessao = screen.getAllByRole('button', { name: 'Editar notas desta sessão' });
        expect(botoesEditarSessao[0]).toBeEnabled();
        expect(botoesEditarSessao[1]).toBeDisabled();

        await user.click(botoesEditarSessao[0]);
        expect(onEditar).toHaveBeenCalledWith('s1');
    });
});
