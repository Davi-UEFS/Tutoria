import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import { chamadaService } from '../../../shared/services/chamadaService';
import { avaliacaoService, type AvaliacaoAlunoResponse } from '../../../shared/services/avaliacaoService';
import { turmaService } from '../../../shared/services/turmaService';
import { buscarSessao } from '../../../shared/services/sessaoService';
import AvaliacaoPage from './AvaliacaoPage';

vi.mock('../../../shared/services/chamadaService');
vi.mock('../../../shared/services/avaliacaoService');
vi.mock('../../../shared/services/turmaService');
vi.mock('../../../shared/services/sessaoService');

const resposta = (nivelOrdem: number): AvaliacaoAlunoResponse => ({
  sessaoId: 's1', alunoId: 'a1', presente: true,
  itens: [{ criterioModeloId: 'c1', nivelOrdem, percentual: nivelOrdem === 2 ? 100 : 80, pesoCriterioMomento: 100, valorCalculado: nivelOrdem === 2 ? 10 : 8 }],
  notaTutorSessao: 8, papelNome: null, notaFixaPapel: null, notaComPapel: 8,
  notaSessaoFinal: 8, bonusPapelMaximo: 1, nivelAvaliacaoPapel: null,
  percentualAvaliacaoPapel: null, descricaoAvaliacaoPapel: null,
  bonusPapel: null, rubricasPapel: [],
});

describe('AvaliacaoPage: salvamento antes da revisão', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
    vi.mocked(turmaService.buscarPorId).mockResolvedValue({ id: 't1', ativa: true } as never);
    vi.mocked(turmaService.buscarConfiguracaoAvaliacao).mockResolvedValue([{
      criterioModeloId: 'c1', nome: 'Participação', peso: 100,
      rubricas: [
        { nivelOrdem: 1, percentual: 80, descricaoCustomizada: 'Bom' },
        { nivelOrdem: 2, percentual: 100, descricaoCustomizada: 'Excelente' },
      ],
    }] as never);
    vi.mocked(chamadaService.obterChamada).mockResolvedValue({
      sessaoId: 's1', turmaId: 't1', nomeTurma: 'Turma', dataPlanejada: '2026-11-19',
      horarioChamadaRealizada: '2026-11-19T13:45:00Z',
      participacoes: [{ alunoId: 'a1', nome: 'Ana', presente: true }],
    } as never);
    vi.mocked(buscarSessao).mockResolvedValue({ id: 's1', problemaId: 'p1', status: 'EM_ANDAMENTO', dataPlanejada: '2026-11-19' } as never);
    vi.mocked(avaliacaoService.obterAvaliacao).mockResolvedValue(resposta(1));
  });

  function abrir() {
    renderWithQueryClient(<MemoryRouter initialEntries={['/turmas/t1/sessoes/s1/avaliacao']}>
      <Routes>
        <Route path="/turmas/:turmaId/sessoes/:sessaoId/avaliacao" element={<AvaliacaoPage />} />
        <Route path="/turmas/:turmaId/sessoes/:sessaoId/revisao" element={<div>Tela de revisão</div>} />
      </Routes>
    </MemoryRouter>);
  }

  async function selecionarExcelente() {
    const user = userEvent.setup();
    const campo = await screen.findByRole('textbox', { name: /Nota de/ });
    await user.clear(campo);
    await user.type(campo, '10');
    await user.tab();
    return user;
  }

  it('impede avançar enquanto salva e libera depois da confirmação', async () => {
    let concluir!: (valor: AvaliacaoAlunoResponse) => void;
    vi.mocked(avaliacaoService.avaliarAluno).mockReturnValue(new Promise(resolve => { concluir = resolve; }));
    abrir();
    expect(await screen.findByText(/Sessão · 19\/11\/2026/)).toBeInTheDocument();
    expect(screen.getByText(/Chamada · 10:45/)).toBeInTheDocument();
    await screen.findByText(/Avaliação salva/);
    const user = await selecionarExcelente();
    const avancar = screen.getByRole('button', { name: /Encerrar avaliação e revisar notas/i });
    expect(avancar).toBeDisabled();
    concluir(resposta(2));
    await waitFor(() => expect(avancar).toBeEnabled());
    await user.click(avancar);
    expect(await screen.findByText('Tela de revisão')).toBeInTheDocument();
  });

  it('mantém bloqueado após falha e libera apenas após nova tentativa bem-sucedida', async () => {
    vi.mocked(avaliacaoService.avaliarAluno)
      .mockRejectedValueOnce(new Error('Falha ao salvar'))
      .mockResolvedValueOnce(resposta(2));
    abrir();
    await screen.findByText(/Avaliação salva/);
    const user = await selecionarExcelente();
    expect(await screen.findByText('Falha ao salvar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Encerrar avaliação e revisar notas/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Tentar salvar novamente/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Encerrar avaliação e revisar notas/i })).toBeEnabled());
    expect(avaliacaoService.avaliarAluno).toHaveBeenCalledTimes(2);
  });

  it('avança para o próximo aluno ao deslizar horizontalmente', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.mocked(chamadaService.obterChamada).mockResolvedValue({
      sessaoId: 's1', turmaId: 't1', nomeTurma: 'Turma', dataPlanejada: '2026-11-19',
      horarioChamadaRealizada: '2026-11-19T13:45:00Z',
      participacoes: [
        { alunoId: 'a1', nome: 'Ana', presente: true },
        { alunoId: 'a2', nome: 'Bia', presente: true },
      ],
    } as never);

    abrir();

    const avaliacaoAna = await screen.findByRole('region', { name: 'Avaliação de Ana' });
    fireEvent.touchStart(avaliacaoAna, {
      touches: [{ identifier: 1, target: avaliacaoAna, clientX: 260, clientY: 120 }],
    });
    fireEvent.touchEnd(avaliacaoAna, {
      changedTouches: [{ identifier: 1, target: avaliacaoAna, clientX: 150, clientY: 122 }],
    });

    expect(await screen.findByRole('region', { name: 'Avaliação de Bia' })).toBeInTheDocument();
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'smooth' })
    ));
    scrollTo.mockRestore();
  });

  it('mantém o aluno atual quando o gesto é vertical', async () => {
    vi.mocked(chamadaService.obterChamada).mockResolvedValue({
      sessaoId: 's1', turmaId: 't1', nomeTurma: 'Turma', dataPlanejada: '2026-11-19',
      horarioChamadaRealizada: '2026-11-19T13:45:00Z',
      participacoes: [
        { alunoId: 'a1', nome: 'Ana', presente: true },
        { alunoId: 'a2', nome: 'Bia', presente: true },
      ],
    } as never);

    abrir();

    const avaliacaoAna = await screen.findByRole('region', { name: 'Avaliação de Ana' });
    fireEvent.touchStart(avaliacaoAna, {
      touches: [{ identifier: 1, target: avaliacaoAna, clientX: 260, clientY: 120 }],
    });
    fireEvent.touchEnd(avaliacaoAna, {
      changedTouches: [{ identifier: 1, target: avaliacaoAna, clientX: 250, clientY: 210 }],
    });

    expect(screen.getByRole('region', { name: 'Avaliação de Ana' })).toBeInTheDocument();
  });
});
