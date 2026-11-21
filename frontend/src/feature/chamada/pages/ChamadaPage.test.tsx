import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ChamadaPage } from './ChamadaPage';
import { chamadaService } from '../../../shared/services/chamadaService';
import { atualizarSessao, buscarSessao, listarTodasSessoesPorTurma } from '../../../shared/services/sessaoService';
import RevisaoNotasSessaoPage from '../../avaliacao/pages/RevisaoNotasSessaoPage';
import { buscarProblemasPorTurma } from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';

vi.mock('../../../shared/services/chamadaService');
vi.mock('../../../shared/services/sessaoService');
vi.mock('../../../shared/services/problemasService');
vi.mock('../../../shared/services/turmaService');

describe('ChamadaPage', () => {
    const sessao = {
        id: 's1',
        problemaId: 'p1',
        dataPlanejada: '2026-10-17',
        status: 'EM_ANDAMENTO',
        autoavaliacao: true,
        avaliacaoPares: false,
    };

    beforeEach(() => {
        vi.resetAllMocks();
        vi.mocked(chamadaService.listarPapeis).mockResolvedValue([]);
        vi.mocked(chamadaService.obterChamada).mockResolvedValue({
            sessaoId: 's1',
            turmaId: 't1',
            nomeTurma: 'Turma de teste',
            dataPlanejada: '2026-10-17',
            participacoes: [],
        });
        vi.mocked(chamadaService.salvarChamada).mockResolvedValue(undefined);
        vi.mocked(listarTodasSessoesPorTurma).mockResolvedValue([sessao]);
        vi.mocked(buscarSessao).mockResolvedValue(sessao);
        vi.mocked(buscarProblemasPorTurma).mockResolvedValue([{ id: 'p1', titulo: 'Problema 1' }] as never);
        vi.mocked(turmaService.buscarPorId).mockResolvedValue({
            nome: 'Turma de teste',
            autoavaliacao: true,
            avaliacaoPares: false
        } as never);
        vi.mocked(atualizarSessao).mockResolvedValue({ ...sessao, status: 'CONCLUIDA' });
    });

    it('finaliza a sessão ativa e navega para a aba Sessões', async () => {
        renderWithQueryClient(
            <MemoryRouter initialEntries={['/turmas/t1/sessao-atual']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessao-atual" element={<ChamadaPage />} />
                    <Route path="/turmas/:turmaId/sessoes/:sessaoId/revisao" element={<RevisaoNotasSessaoPage />} />
                    <Route path="/turmas/:turmaId/sessoes" element={<div>Aba Sessões</div>} />
                </Routes>
            </MemoryRouter>
        );

        await screen.findByText(/Chamada não registrada/);
        const botaoFinalizar = await screen.findByRole('button', { name: 'Encerrar avaliação e revisar notas' });
        expect(chamadaService.listarPapeis).toHaveBeenCalledTimes(1);
        expect(chamadaService.obterChamada).toHaveBeenCalledTimes(1);

        fireEvent.click(botaoFinalizar);
        vi.mocked(listarTodasSessoesPorTurma).mockResolvedValue([{ ...sessao, status: 'CONCLUIDA' }]);
        fireEvent.click(await screen.findByRole('button', { name: 'Confirmar notas e concluir sessão' }));

        expect(await screen.findByText('Aba Sessões')).toBeInTheDocument();
        expect(chamadaService.listarPapeis).toHaveBeenCalledTimes(1);
        expect(chamadaService.salvarChamada).toHaveBeenCalledWith({ sessaoId: 's1', participacoes: [] });
        await waitFor(() => {
            expect(chamadaService.obterChamada).toHaveBeenCalled();
            expect(listarTodasSessoesPorTurma).toHaveBeenCalled();
        });
        expect(atualizarSessao).toHaveBeenCalledWith({
            sessao: 's1',
            problema: 'p1',
            dataPlanejada: '2026-10-17',
            status: 'CONCLUIDA',
            autoavaliacao: true,
            avaliacaoPares: false,
        });
    });
});
