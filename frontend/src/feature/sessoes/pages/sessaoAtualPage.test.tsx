import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import VerSessaoPage from './sessaoAtualPage';
import { listarSessoesPorTurma, listarSessoesPorProblema } from '../../../shared/services/sessaoService';
import { buscarProblemasPorTurma } from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';
import { inscricaoService } from '../../../shared/services/inscricaoService';

// Mocks
vi.mock('../../../shared/services/sessaoService');
vi.mock('../../../shared/services/problemasService');
vi.mock('../../../shared/services/turmaService');
vi.mock('../../../shared/services/inscricaoService');

describe('VerSessaoPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        (buscarProblemasPorTurma as any).mockResolvedValue([
            { id: 'p1', titulo: 'Problema 1', dataInicio: '2026-01-01', dataFim: '2026-12-31' }
        ]);
        (listarSessoesPorProblema as any).mockResolvedValue({ content: [] });
        (listarSessoesPorTurma as any).mockResolvedValue({ content: [] });
        vi.mocked(inscricaoService.listarTodosAlunosDaTurma).mockResolvedValue([
            { id: 'a1', nome: 'Aluno 1', fotoPerfilUrl: null, matricula: null, inscricaoAtiva: true },
        ]);
        (turmaService.buscarPorId as any).mockResolvedValue({ nome: 'Matemática', ativa: true });
    });

    it('deve exibir a mensagem de que não há sessão planeada quando nenhuma estiver ativa', async () => {
        renderWithQueryClient(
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
        expect(screen.getByRole('button', { name: 'Criar Sessão Agora' })).toBeInTheDocument();
    });

    it('deve abrir a avaliação por rubricas ao iniciar a avaliação', async () => {
        const sessao = {
            id: 's1',
            problemaId: 'p1',
            dataPlanejada: '2026-10-17',
            status: 'EM_ANDAMENTO',
            autoavaliacao: false,
            avaliacaoPares: false,
        };
        (listarSessoesPorProblema as any).mockResolvedValue({ content: [sessao] });
        (listarSessoesPorTurma as any).mockResolvedValue({ content: [sessao] });

        renderWithQueryClient(
            <MemoryRouter initialEntries={['/turmas/123/sessao-atual']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessao-atual" element={<VerSessaoPage />} />
                    <Route
                        path="/turmas/:turmaId/sessoes/:sessaoId/avaliacao"
                        element={<div data-testid="pagina-avaliacao">Avaliação por rubricas</div>}
                    />
                </Routes>
            </MemoryRouter>
        );

        const botaoIniciarAvaliacao = await screen.findByRole('button', {
            name: /iniciar avaliação/i,
        });
        fireEvent.click(botaoIniciarAvaliacao);

        expect(await screen.findByTestId('pagina-avaliacao')).toBeInTheDocument();
    });
});
