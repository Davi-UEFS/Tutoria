import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import VerSessaoPage from './sessaoAtualPage';
import * as sessaoService from '../services/sessaoService';
import * as problemaService from '../services/problemaService';
import { api } from '../../../shared/services/api';

// Mocks dos serviços
vi.mock('../services/sessaoService');
vi.mock('../services/problemaService');
vi.mock('../../../shared/services/api', () => ({
    api: { get: vi.fn(), post: vi.fn() }
}));

const mockProblemas = [{ id: 'prob-1', titulo: 'Problema 1', dataInicio: '', dataFim: '' }];
const mockSessoes = [{
    id: 'sessao-1',
    problemaId: 'prob-1',
    dataPlanejada: '2026-10-14',
    status: 'EM_ANDAMENTO',
    autoavaliacao: false,
    avaliacaoPares: false
}];
const mockAlunos = [{ id: 'aluno-1', nome: 'João Vitor', fotoUrl: '' }];

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/turma/123/sessao-atual']}>
            <Routes>
                <Route path="/turma/:turmaId/sessao-atual" element={<VerSessaoPage />} />
            </Routes>
        </MemoryRouter>
    );
}

describe('VerSessaoPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renderiza os dados da sessão atual e a lista de alunos com sucesso', async () => {
        vi.mocked(problemaService.buscarProblemasPorTurma).mockResolvedValue(mockProblemas);
        vi.mocked(sessaoService.listarSessoesPorProblema).mockResolvedValue({
            content: mockSessoes, pageable: {} as any, totalElements: 1, totalPages: 1, number: 0, size: 10, first: true, last: true, empty: false
        });
        vi.mocked(api.get).mockResolvedValue({ data: mockAlunos });

        renderPagina();

        expect(screen.getByText(/Carregando sessão atual/i)).toBeInTheDocument();

        await waitFor(() => {
            expect(screen.getByText('Sessão 1')).toBeInTheDocument();
            expect(screen.getByText('João Vitor')).toBeInTheDocument(); // Aluno renderizado
        });
    });

    it('mostra tela vazia e permite abrir nova sessão caso não exista sessão em andamento', async () => {
        vi.mocked(problemaService.buscarProblemasPorTurma).mockResolvedValue(mockProblemas);
        vi.mocked(sessaoService.listarSessoesPorProblema).mockResolvedValue({
            content: [], pageable: {} as any, totalElements: 0, totalPages: 0, number: 0, size: 10, first: true, last: true, empty: true
        });
        vi.mocked(api.get).mockResolvedValue({ data: [] });

        const user = userEvent.setup();
        renderPagina();

        await waitFor(() => {
            expect(screen.getByText(/Não há nenhuma sessão em andamento/i)).toBeInTheDocument();
        });

        await user.click(screen.getByRole('button', { name: /Abrir nova sessão/i }));

        expect(screen.getByRole('heading', { name: /Abrir nova sessão/i })).toBeInTheDocument();
    });
});