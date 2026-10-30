import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { VerProblemaPage } from './verProblemaPage';
import * as problemasService from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';
import { listarSessoesPorProblema } from '../../../shared/services/sessaoService';

vi.mock('../../../shared/services/detalhesProblemaService', () => ({
    detalhesProblemaService: { carregarIndicadores: vi.fn().mockResolvedValue({ media: null, frequencia: null, avisos: [] }) },
}));

vi.mock('../../../shared/services/problemasService', () => ({
    buscarProblemaPorId: vi.fn(),
}));

vi.mock('../../../shared/services/turmaService', () => ({
    turmaService: {
        buscarPorId: vi.fn(),
    }
}));

// Simula o arquivo do serviço de sessão
vi.mock('../../../shared/services/sessaoService', () => ({
    listarSessoesPorProblema: vi.fn(),
}));

const renderPagina = (turmaId = 'turma-1', id = 'problema-123') => {
    return render(
        <MemoryRouter initialEntries={[`/turmas/${turmaId}/problemas/${id}`]}>
            <Routes>
                <Route path="/turmas/:turmaId/problemas/:id" element={<VerProblemaPage />} />
            </Routes>
        </MemoryRouter>
    );
};

describe('VerProblemaPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        
        // Mock padrão para a turma
        vi.mocked(turmaService.buscarPorId).mockResolvedValue({
            id: 'turma-1',
            nome: 'Turma de Teste',
        } as any);

        // Mock padrão para sessoes
        vi.mocked(listarSessoesPorProblema).mockResolvedValue({
            content: []
        } as any);
    });

    it('exibe loader enquanto busca dados e depois renderiza informações do problema', async () => {
        vi.mocked(problemasService.buscarProblemaPorId).mockResolvedValue({
            id: 'problema-123',
            titulo: 'Análise de Algoritmos',
            dataInicio: '2024-02-01',
            dataFim: '2024-03-01'
        });

        renderPagina();

        expect(screen.getByRole('progressbar')).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getAllByText('Análise de Algoritmos')).toHaveLength(2);
            expect(screen.getByText('Turma de Teste')).toBeInTheDocument(); // Valida se o cabeçalho novo renderizou
        });
        
        expect(screen.getByText(/01\/02\/2024 a 01\/03\/2024/i)).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: /feedback coletivo/i })).toBeInTheDocument();
    });

    it('mostra mensagem de não encontrado se ocorrer falha na busca', async () => {
        vi.mocked(problemasService.buscarProblemaPorId).mockResolvedValue(null as any);

        renderPagina();

        await waitFor(() => {
            // Nova mensagem de erro definida na estilização
            expect(screen.getByText('Problema não encontrado ou ocorreu um erro na requisição.')).toBeInTheDocument();
        });
    });
});