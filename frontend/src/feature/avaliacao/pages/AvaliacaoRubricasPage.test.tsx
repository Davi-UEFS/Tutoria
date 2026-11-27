import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import { chamadaService } from '../../../shared/services/chamadaService';
import { avaliacaoService } from '../../../shared/services/avaliacaoService';
import { turmaService } from '../../../shared/services/turmaService';
import { buscarSessao } from '../../../shared/services/sessaoService';
import AvaliacaoRubricasPage from './AvaliacaoRubricasPage';

vi.mock('../../../shared/services/chamadaService');
vi.mock('../../../shared/services/avaliacaoService');
vi.mock('../../../shared/services/turmaService');
vi.mock('../../../shared/services/sessaoService');

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.mocked(turmaService.buscarConfiguracaoAvaliacao).mockResolvedValue([{ criterioModeloId: 'c1', nome: 'Participação', peso: 100,
    rubricas: [{ nivelOrdem: 1, percentual: 0, descricaoCustomizada: 'Não atende' }, { nivelOrdem: 2, percentual: 100, descricaoCustomizada: 'Atende' }] }] as never);
  vi.mocked(chamadaService.obterChamada).mockResolvedValue({ sessaoId: 's1', turmaId: 't1', nomeTurma: 'Turma', dataPlanejada: '2026-11-19',
    participacoes: [{ alunoId: 'a1', nome: 'Ana', presente: true }] } as never);
  vi.mocked(buscarSessao).mockResolvedValue({ id: 's1', problemaId: 'p1', status: 'EM_ANDAMENTO', dataPlanejada: '2026-11-19' } as never);
  vi.mocked(avaliacaoService.obterAvaliacao).mockResolvedValue({ sessaoId: 's1', alunoId: 'a1', presente: true, itens: [], notaTutorSessao: null,
    papelNome: null, notaFixaPapel: null, notaComPapel: null, notaSessaoFinal: null, bonusPapelMaximo: 1, nivelAvaliacaoPapel: null,
    percentualAvaliacaoPapel: null, descricaoAvaliacaoPapel: null, bonusPapel: null, rubricasPapel: [] });
});

it('impede avançar à revisão enquanto o aluno presente não foi avaliado', async () => {
  renderWithQueryClient(<MemoryRouter initialEntries={['/turmas/t1/sessoes/s1/avaliacao']}>
    <Routes><Route path="/turmas/:turmaId/sessoes/:sessaoId/avaliacao" element={<AvaliacaoRubricasPage />} /></Routes>
  </MemoryRouter>);
  expect(await screen.findByText(/Há alterações de rubricas ainda não salvas/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Encerrar avaliação e revisar notas/i })).toBeDisabled();
});

it('troca o aluno ao deslizar horizontalmente na avaliação por rubricas', async () => {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.mocked(chamadaService.obterChamada).mockResolvedValue({
    sessaoId: 's1', turmaId: 't1', nomeTurma: 'Turma', dataPlanejada: '2026-11-19',
    participacoes: [
      { alunoId: 'a1', nome: 'Ana', presente: true },
      { alunoId: 'a2', nome: 'Bia', presente: true },
    ],
  } as never);

  renderWithQueryClient(<MemoryRouter initialEntries={['/turmas/t1/sessoes/s1/avaliacao']}>
    <Routes><Route path="/turmas/:turmaId/sessoes/:sessaoId/avaliacao" element={<AvaliacaoRubricasPage />} /></Routes>
  </MemoryRouter>);

  const avaliacaoAna = await screen.findByRole('region', { name: 'Avaliação de Ana' });
  fireEvent.touchStart(avaliacaoAna, {
    touches: [{ identifier: 1, target: avaliacaoAna, clientX: 260, clientY: 120 }],
  });
  fireEvent.touchEnd(avaliacaoAna, {
    changedTouches: [{ identifier: 1, target: avaliacaoAna, clientX: 150, clientY: 122 }],
  });

  expect(await screen.findByRole('region', { name: 'Avaliação de Bia' })).toBeInTheDocument();
  await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' })));
  scrollTo.mockRestore();
});
