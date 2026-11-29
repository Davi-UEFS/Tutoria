import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buscarProblemasPorTurma } from '../../../shared/services/problemasService';
import { relatorioService } from '../../../shared/services/relatorioService';
import { baixarArquivoRelatorio } from '../utils/relatorio';
import GerarRelatorioDialog from './GerarRelatorioDialog';

vi.mock('../../../shared/services/problemasService', () => ({
    buscarProblemasPorTurma: vi.fn(),
}));

vi.mock('../../../shared/services/relatorioService', () => ({
    relatorioService: {
        gerar: vi.fn(),
    },
}));

vi.mock('../utils/relatorio', () => ({
    baixarArquivoRelatorio: vi.fn(),
}));

describe('GerarRelatorioDialog', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.mocked(buscarProblemasPorTurma).mockResolvedValue([
            { id: 'p1', titulo: 'Problema 1', dataInicio: '2026-03-01', dataFim: '2026-03-20' },
        ]);
    });

    it('gera e baixa o relatório da turma em Excel e fecha o modal', async () => {
        const blob = new Blob(['xlsx'], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        vi.mocked(relatorioService.gerar).mockResolvedValue(blob);

        const user = userEvent.setup();
        const onClose = vi.fn();

        render(<GerarRelatorioDialog open onClose={onClose} turmaId="turma-1" />);

        const botaoBaixar = screen.getByRole('button', { name: 'Baixar Relatório' });
        await waitFor(() => expect(botaoBaixar).toBeEnabled());

        await user.click(botaoBaixar);

        await waitFor(() => {
            expect(relatorioService.gerar).toHaveBeenCalledWith('turma-1', {
                formato: 'xlsx',
                escopo: 'turma',
                problemaId: undefined,
                incluirPresenca: true,
                incluirDetalhes: true,
                incluirCargos: false,
            });
        });

        expect(baixarArquivoRelatorio).toHaveBeenCalledWith(blob, 'turma-1', 'xlsx');
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('exibe tela "Relatório vazio" quando a API retorna null (HTTP 204)', async () => {
        vi.mocked(relatorioService.gerar).mockResolvedValue(null);

        const user = userEvent.setup();
        const onClose = vi.fn();

        render(<GerarRelatorioDialog open onClose={onClose} turmaId="turma-1" />);

        const botaoBaixar = screen.getByRole('button', { name: 'Baixar Relatório' });
        await waitFor(() => expect(botaoBaixar).toBeEnabled());

        await user.click(botaoBaixar);

        expect(await screen.findByText('Relatório vazio')).toBeInTheDocument();
        expect(baixarArquivoRelatorio).not.toHaveBeenCalled();

        await user.click(screen.getByRole('button', { name: 'Voltar' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('exibe alerta de erro quando a geração do relatório falha', async () => {
        vi.mocked(relatorioService.gerar).mockRejectedValue(
            new Error('Você não tem permissão para gerar este relatório.'),
        );

        const user = userEvent.setup();

        render(<GerarRelatorioDialog open onClose={vi.fn()} turmaId="turma-1" />);

        const botaoBaixar = screen.getByRole('button', { name: 'Baixar Relatório' });
        await waitFor(() => expect(botaoBaixar).toBeEnabled());

        await user.click(botaoBaixar);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Você não tem permissão para gerar este relatório.',
        );
    });
});
