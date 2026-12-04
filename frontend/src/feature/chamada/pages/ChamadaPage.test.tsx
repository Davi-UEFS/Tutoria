import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { ChamadaPage } from './ChamadaPage';
import { chamadaService } from '../../../shared/services/chamadaService';
import { atualizarSessao, buscarSessao, listarTodasSessoesPorTurma, type Sessao } from '../../../shared/services/sessaoService';
import RevisaoNotasSessaoPage from '../../avaliacao/pages/RevisaoNotasSessaoPage';
import { buscarProblemasPorTurma } from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';
import { autoavaliacaoService } from '../../../shared/services/autoavaliacaoService';

vi.mock('../../../shared/services/chamadaService');
vi.mock('../../../shared/services/sessaoService');
vi.mock('../../../shared/services/problemasService');
vi.mock('../../../shared/services/turmaService');
vi.mock('../../../shared/services/autoavaliacaoService');

describe('ChamadaPage', () => {
    const sessao: Sessao = {
        id: 's1',
        problemaId: 'p1',
        dataPlanejada: '2026-10-17',
        status: 'EM_ANDAMENTO',
        modeloAvaliacao: 'DIRETA',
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
            ativa: true,
            autoavaliacao: true,
            avaliacaoPares: false,
            pesoTutor: 60,
            pesoAutovaliacao: 20,
            pesoAvaliacaoPares: 20,
        } as never);
        vi.mocked(atualizarSessao).mockResolvedValue({ ...sessao, status: 'CONCLUIDA' });
        vi.mocked(autoavaliacaoService.consultarProgresso).mockResolvedValue({
            autoavaliacaoHabilitada: true,
            autoavaliacaoAberta: false,
            avaliacaoParesHabilitada: false,
            avaliacaoParesAberta: false,
            alunos: [],
        });
        vi.mocked(autoavaliacaoService.atualizarLiberacao).mockResolvedValue({
            autoavaliacaoHabilitada: true,
            autoavaliacaoAberta: true,
            avaliacaoParesHabilitada: false,
            avaliacaoParesAberta: false,
            alunos: [],
        });
    });

    it('finaliza a sessão ativa e navega para a aba Sessões', async () => {
        const user = userEvent.setup();
        renderWithQueryClient(
            <MemoryRouter initialEntries={['/turmas/t1/sessao-atual']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessao-atual" element={<ChamadaPage />} />
                    <Route path="/turmas/:turmaId/sessoes/:sessaoId/revisao" element={<RevisaoNotasSessaoPage />} />
                    <Route
                        path="/turmas/:turmaId/sessoes"
                        element={<Link to="/turmas/t1/sessao-atual">Aba Sessões</Link>}
                    />
                </Routes>
            </MemoryRouter>
        );

        expect(await screen.findByText(/17\/10\/2026/)).toBeInTheDocument();
        await screen.findByText(/Chamada não registrada/);
        const botaoFinalizar = await screen.findByRole('button', { name: 'Encerrar avaliação e revisar notas' });
        expect(chamadaService.listarPapeis).toHaveBeenCalledTimes(1);
        expect(chamadaService.obterChamada).toHaveBeenCalledTimes(1);

        await user.click(botaoFinalizar);
        vi.mocked(listarTodasSessoesPorTurma).mockResolvedValue([{ ...sessao, status: 'CONCLUIDA' }]);
        await screen.findByRole('button', { name: 'Confirmar notas e concluir sessão' });
        await waitFor(() => expect(screen.getByRole('button', { name: 'Confirmar notas e concluir sessão' })).toBeEnabled());
        await user.click(screen.getByRole('button', { name: 'Confirmar notas e concluir sessão' }));

        await screen.findByRole('link', { name: 'Aba Sessões' });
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

        fireEvent.click(screen.getByRole('link', { name: 'Aba Sessões' }));
        expect(await screen.findByRole('button', { name: 'Criar Sessão Agora' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Avaliações' })).not.toBeInTheDocument();
    });

    it('permite revisar notas ao editar a chamada de uma sessão concluída', async () => {
        vi.mocked(listarTodasSessoesPorTurma).mockResolvedValue([{ ...sessao, status: 'CONCLUIDA' }]);

        renderWithQueryClient(
            <MemoryRouter initialEntries={['/turmas/t1/sessoes/s1/chamada']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessoes/:sessaoId/chamada" element={<ChamadaPage />} />
                    <Route
                        path="/turmas/:turmaId/sessoes/:sessaoId/revisao"
                        element={<div>Revisão de notas da sessão</div>}
                    />
                </Routes>
            </MemoryRouter>
        );

        fireEvent.click(await screen.findByRole('button', { name: 'Encerrar avaliação e revisar notas' }));

        expect(await screen.findByText('Revisão de notas da sessão')).toBeInTheDocument();
        expect(chamadaService.salvarChamada).toHaveBeenCalledWith({ sessaoId: 's1', participacoes: [] });
    });

    it('permite liberar autoavaliação na chamada', async () => {
        renderWithQueryClient(
            <MemoryRouter initialEntries={['/turmas/t1/sessao-atual']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessao-atual" element={<ChamadaPage />} />
                </Routes>
            </MemoryRouter>
        );

        await waitFor(() => {
            expect(autoavaliacaoService.consultarProgresso).toHaveBeenCalledWith('s1');
        });
        const liberar = await screen.findByText('Liberar autoavaliação');
        fireEvent.click(liberar);

        await waitFor(() => {
            expect(autoavaliacaoService.atualizarLiberacao).toHaveBeenCalledWith('s1', {
                autoavaliacaoAberta: true,
                avaliacaoParesAberta: false,
            });
        });
    });

});
