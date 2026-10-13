import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProblemasPage from './problemasPage';

// Importações dos serviços a serem mockados
import * as problemasService from '../services/problemasService';
import { turmaService } from '../services/turmaService';
import * as sessaoService from '../services/sessaoService';

// Mock dos serviços para isolar os testes
vi.mock('../services/problemasService', () => ({
    buscarProblemasPorTurma: vi.fn(),
    criarProblema: vi.fn(),
    excluirProblema: vi.fn(),
}));

vi.mock('../services/turmaService', () => ({
    turmaService: {
        buscarPorId: vi.fn(),
    }
}));

vi.mock('../services/sessaoService', () => ({
    listarSessoesPorProblema: vi.fn(),
}));

const renderPagina = () => {
    return render(
        <MemoryRouter initialEntries={['/turmas/123e4567-e89b-12d3-a456-426614174000/problemas']}>
            <Routes>
                <Route path="/turmas/:turmaId/problemas" element={<ProblemasPage />} />
            </Routes>
        </MemoryRouter>
    );
};

describe('ProblemasPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        // Mocks base para não quebrar o Promise.all() do useEffect
        vi.mocked(turmaService.buscarPorId).mockResolvedValue({
            id: '123e4567-e89b-12d3-a456-426614174000',
            nome: 'Turma de Teste',
        } as any);

        // Por padrão, retorna 0 sessões
        vi.mocked(sessaoService.listarSessoesPorProblema).mockResolvedValue([]);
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
        vi.mocked(problemasService.buscarProblemasPorTurma).mockResolvedValue([]);
        vi.mocked(problemasService.criarProblema).mockResolvedValue({
            id: '2', titulo: 'Novo Problema', dataInicio: '2023-11-01', dataFim: '2023-11-05'
        });

        const user = userEvent.setup();
        renderPagina();

        await waitFor(() => {
            expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
        });

        await user.click(screen.getByText(/criar novo problema/i));

        // Preencher modal
        const inputs = document.querySelectorAll('input');
        // Supondo a ordem: nome, inicio, fim pelos CustomInputs
        await user.type(inputs[0], 'Novo Problema');
        await user.type(inputs[1], '2023-11-01');
        await user.type(inputs[2], '2023-11-05');

        await user.click(screen.getByRole('button', { name: /^salvar$/i }));

        await waitFor(() => {
            expect(screen.getByText('Novo Problema')).toBeInTheDocument();
        });
        expect(problemasService.criarProblema).toHaveBeenCalled();
    });
});