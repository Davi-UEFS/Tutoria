import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import SessoesPage from './sessoesPage';
import * as sessaoService from '../services/sessaoService';
import * as problemaService from '../services/problemaService';

vi.mock('../services/sessaoService');
vi.mock('../services/problemaService');

const mockProblemas = [{ id: 'prob-1', titulo: 'Problema de Redes', dataInicio: '', dataFim: '' }];
const mockSessoes = [{
    id: 'sessao-1',
    problemaId: 'prob-1',
    dataPlanejada: '2026-10-15',
    status: 'PLANEJADA',
    autoavaliacao: true,
    avaliacaoPares: false
}];

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/turma/123/sessoes']}>
            <Routes>
                <Route path="/turma/:turmaId/sessoes" element={<SessoesPage />} />
            </Routes>
        </MemoryRouter>
    );
}

describe('SessoesPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('carrega e exibe a lista de sessões', async () => {
        vi.mocked(problemaService.buscarProblemasPorTurma).mockResolvedValue(mockProblemas);
        vi.mocked(sessaoService.listarSessoesPorTurma).mockResolvedValue({
            content: mockSessoes, pageable: {} as any, totalElements: 1, totalPages: 1, number: 0, size: 10, first: true, last: true, empty: false
        });

        renderPagina();

        await waitFor(() => {
            expect(screen.getByText('Sessão 01')).toBeInTheDocument();
            expect(screen.getByText('Problema de Redes')).toBeInTheDocument();
        });
    });

    it('abre o modal de planejamento de sessão', async () => {
        vi.mocked(problemaService.buscarProblemasPorTurma).mockResolvedValue(mockProblemas);
        vi.mocked(sessaoService.listarSessoesPorTurma).mockResolvedValue({
            content: [], pageable: {} as any, totalElements: 0, totalPages: 0, number: 0, size: 10, first: true, last: true, empty: true
        });

        const user = userEvent.setup();
        renderPagina();

        await waitFor(() => expect(screen.getByText('Nenhuma sessão encontrada.')).toBeInTheDocument());

        await user.click(screen.getByRole('button', { name: /Planejar Sessão/i }));

        expect(screen.getByRole('heading', { name: /Planejar sessão/i })).toBeInTheDocument();
    });
});