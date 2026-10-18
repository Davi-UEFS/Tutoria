import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import VerSessaoPage from './sessaoAtualPage';
import { listarSessoesPorTurma, listarSessoesPorProblema } from '../services/sessaoService';
import { buscarProblemasPorTurma } from '../services/problemaService';
import { turmaService } from '../services/turmaService';

// Mocks
vi.mock('../services/sessaoService');
vi.mock('../services/problemaService');
vi.mock('../services/turmaService');

describe('VerSessaoPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        
        (buscarProblemasPorTurma as any).mockResolvedValue([{ id: 'p1', titulo: 'Problema 1' }]);
        (listarSessoesPorProblema as any).mockResolvedValue({ content: [] });
        (listarSessoesPorTurma as any).mockResolvedValue({ content: [] });
        (turmaService.listarAlunosDaTurma as any).mockResolvedValue([{ id: 'a1', nome: 'Aluno 1', fotoPerfilUrl: '' }]);
        (turmaService.buscarPorId as any).mockResolvedValue({ nome: 'Matemática' });
    });

    it('deve exibir a mensagem de que não há sessão planeada quando nenhuma estiver ativa', async () => {
        render(
            <MemoryRouter initialEntries={['/turmas/123/sessao-atual']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessao-atual" element={<VerSessaoPage />} />
                </Routes>
            </MemoryRouter>
        );

        await waitFor(() => {
            expect(screen.getByText('Matemática')).toBeInTheDocument();
        });

        expect(screen.getByText('Não há nenhuma sessão planejada.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Criar nova sessão' })).toBeInTheDocument();
    });
});