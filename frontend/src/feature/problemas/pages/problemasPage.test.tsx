import { screen, waitFor, within } from '@testing-library/react';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProblemasPage from './problemasPage';

// Importações dos serviços a serem mockados
import * as problemasService from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';
import * as sessaoService from '../../../shared/services/sessaoService';

// Mock dos serviços para isolar os testes
vi.mock('../../../shared/services/problemasService', () => ({
    buscarProblemasPorTurma: vi.fn(),
    criarProblema: vi.fn(),
    excluirProblema: vi.fn(),
    atualizarProblema: vi.fn(),
}));

vi.mock('../../../shared/services/turmaService', () => ({
    turmaService: {
        buscarPorId: vi.fn(),
    }
}));

vi.mock('../../../shared/services/sessaoService', () => ({
    listarTodasSessoesPorTurma: vi.fn(),
}));

const renderPagina = () => {
    return renderWithQueryClient(
        <MemoryRouter initialEntries={['/turmas/123e4567-e89b-12d3-a456-426614174000/problemas']}>
            <Routes>
                <Route path="/turmas/:turmaId/problemas" element={<ProblemasPage />} />
            </Routes>
        </MemoryRouter>
    );
};

describe('ProblemasPage', () => {
    beforeEach(() => {
        vi.resetAllMocks();

        vi.mocked(turmaService.buscarPorId).mockResolvedValue({
            id: '123e4567-e89b-12d3-a456-426614174000',
            nome: 'Turma de Teste',
            ativa: true,
        } as any);

        vi.mocked(sessaoService.listarTodasSessoesPorTurma).mockResolvedValue([]);
    });

    it('renderiza a lista de problemas e o nome da turma', async () => {
        vi.mocked(problemasService.buscarProblemasPorTurma).mockResolvedValue([
            { id: '1', titulo: 'Problema 1', dataInicio: '2023-10-01', dataFim: '2023-10-10' }
        ]);

        renderPagina();

        expect(screen.getByRole('progressbar')).toBeInTheDocument(); // Loading state

        await waitFor(() => {
            expect(screen.getByText('Problema 1')).toBeInTheDocument();
            expect(screen.getByText('Turma de Teste')).toBeInTheDocument(); // Confirma se carregou o Header com nome da turma
        });
    });

    it('abre o modal de criação e adiciona um problema', async () => {
        const novoProblema = {
            id: '2', titulo: 'Novo Problema', dataInicio: '2023-11-01', dataFim: '2023-11-05'
        };
        vi.mocked(problemasService.buscarProblemasPorTurma)
            .mockResolvedValueOnce([])
            .mockResolvedValue([novoProblema]);
        vi.mocked(problemasService.criarProblema).mockResolvedValue(novoProblema);

        const user = userEvent.setup();
        const { queryClient } = renderPagina();

        await waitFor(() => {
            expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
        });

        await user.click(screen.getByText(/criar novo problema/i));

        const dialog = await screen.findByRole('dialog', { name: /criar novo problema/i });
        const dialogInputs = dialog.querySelectorAll('input');
        
        await user.type(dialogInputs[0], 'Novo Problema');
        await user.type(dialogInputs[1], '2023-11-01');
        await user.type(dialogInputs[2], '2023-11-05');

        await user.click(within(dialog).getByRole('button', { name: /^salvar$/i }));

        await waitFor(() => {
            expect(screen.getByText('Novo Problema')).toBeInTheDocument();
        });
        expect(problemasService.criarProblema).toHaveBeenCalledWith(
            '123e4567-e89b-12d3-a456-426614174000',
            { titulo: 'Novo Problema', dataInicio: '2023-11-01', dataFim: '2023-11-05' },
        );
        expect(problemasService.buscarProblemasPorTurma).toHaveBeenCalledTimes(2);
        expect(queryClient.getQueryData([
            'problemas', 'listas', 'turma', '123e4567-e89b-12d3-a456-426614174000',
        ])).toEqual([novoProblema]);
    });
});
