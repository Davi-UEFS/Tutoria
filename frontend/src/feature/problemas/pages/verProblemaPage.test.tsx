import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { VerProblemaPage } from './verProblemaPage';
import * as problemasService from '../services/problemasService';

vi.mock('../services/problemasService', () => ({
    buscarProblemaPorId: vi.fn(),
}));

const renderPagina = (id = 'problema-123') => {
    return render(
        <MemoryRouter initialEntries={[`/problemas/${id}`]}>
            <Routes>
                <Route path="/problemas/:id" element={<VerProblemaPage />} />
            </Routes>
        </MemoryRouter>
    );
};

describe('VerProblemaPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('exibe loader enquanto busca dados e depois renderiza informações do problema', async () => {
        vi.mocked(problemasService.buscarProblemaPorId).mockResolvedValue({
            id: 'problema-123',
            titulo: 'Análise de Algoritmos',
            dataInicio: '2024-02-01',
            dataFim: '2024-03-01'
        });

        renderPagina('problema-123');

        expect(screen.getByRole('progressbar')).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getByText('Análise de Algoritmos')).toBeInTheDocument();
        });
        
        expect(screen.getByText(/2024-02-01 a 2024-03-01/i)).toBeInTheDocument();
        expect(screen.getByText(/feedback coletivo/i)).toBeInTheDocument();
    });

    it('mostra mensagem de não encontrado se ocorrer falha na busca', async () => {
        vi.mocked(problemasService.buscarProblemaPorId).mockResolvedValue(null as any);

        renderPagina('inexistente');

        await waitFor(() => {
            expect(screen.getByText('Problema não encontrado.')).toBeInTheDocument();
        });
    });
});