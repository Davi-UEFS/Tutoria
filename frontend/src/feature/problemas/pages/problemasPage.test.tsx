import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProblemasPage from './problemasPage';
import * as problemasService from '../services/problemasService';

// Mock dos serviços para isolar os testes
vi.mock('../services/problemasService', () => ({
    buscarProblemasPorTurma: vi.fn(),
    criarProblema: vi.fn(),
    excluirProblema: vi.fn(),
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
    });

    it('renderiza a lista de problemas carregada', async () => {
        vi.mocked(problemasService.buscarProblemasPorTurma).mockResolvedValue([
            { id: '1', titulo: 'Problema 1', dataInicio: '2023-10-01', dataFim: '2023-10-10' }
        ]);

        renderPagina();

        expect(screen.getByRole('progressbar')).toBeInTheDocument(); // Loading state

        await waitFor(() => {
            expect(screen.getByText('Problema 1')).toBeInTheDocument();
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