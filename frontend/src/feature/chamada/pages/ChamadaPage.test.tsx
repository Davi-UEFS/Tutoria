import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ChamadaPage } from './ChamadaPage';
import { chamadaService } from '../services/chamadaService';
import { atualizarSessao, listarSessoesPorProblema, listarSessoesPorTurma } from '../../sessoes/services/sessaoService';
import { buscarProblemasPorTurma } from '../../problemas/services/problemasService';
import { turmaService } from '../../turmas/services/turmaService';

vi.mock('../services/chamadaService');
vi.mock('../../sessoes/services/sessaoService');
vi.mock('../../problemas/services/problemasService');
vi.mock('../../turmas/services/turmaService');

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
        vi.clearAllMocks();
        vi.mocked(chamadaService.listarPapeis).mockResolvedValue([]);
        vi.mocked(chamadaService.obterChamada).mockResolvedValue({
            sessaoId: 's1',
            turmaId: 't1',
            nomeTurma: 'Turma de teste',
            dataPlanejada: '2026-10-17',
            participacoes: [],
        });
        vi.mocked(listarSessoesPorProblema).mockResolvedValue({ content: [sessao] } as never);
        vi.mocked(listarSessoesPorTurma).mockResolvedValue({ content: [sessao] } as never);
        vi.mocked(buscarProblemasPorTurma).mockResolvedValue([{ id: 'p1', titulo: 'Problema 1' }] as never);
        vi.mocked(turmaService.buscarPorId).mockResolvedValue({
            nome: 'Turma de teste',
            autoavaliacao: true,
            avaliacaoPares: false
        } as never);
        vi.mocked(atualizarSessao).mockResolvedValue({ ...sessao, status: 'CONCLUIDA' });
    });

    it('finaliza a sessão ativa e navega para a aba Sessões', async () => {
        render(
            <MemoryRouter initialEntries={['/turmas/t1/sessao-atual']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessao-atual" element={<ChamadaPage />} />
                    <Route path="/turmas/:turmaId/sessoes" element={<div>Aba Sessões</div>} />
                </Routes>
            </MemoryRouter>
        );

        fireEvent.click(await screen.findByRole('button', { name: 'Finalizar sessão' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

        expect(await screen.findByText('Aba Sessões')).toBeInTheDocument();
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
