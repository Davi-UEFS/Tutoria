import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ChamadaPage } from './ChamadaPage';
import { chamadaService } from '../../../shared/services/chamadaService';
import { atualizarSessao, listarSessoesPorProblema, listarSessoesPorTurma } from '../../../shared/services/sessaoService';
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

        const botaoFinalizar = await screen.findByRole('button', { name: 'Finalizar sessão' });
        expect(chamadaService.listarPapeis).toHaveBeenCalledTimes(1);
        expect(chamadaService.obterChamada).toHaveBeenCalledTimes(1);

        fireEvent.click(botaoFinalizar);
        fireEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));

        expect(await screen.findByText('Aba Sessões')).toBeInTheDocument();
        expect(chamadaService.listarPapeis).toHaveBeenCalledTimes(1);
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
