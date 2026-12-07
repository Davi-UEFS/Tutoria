import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import { turmaService, type TurmaResponseDTO } from '../../../shared/services/turmaService';
import { chamadaService } from '../../../shared/services/chamadaService';
import { avaliacaoService } from '../../../shared/services/avaliacaoService';
import { atualizarSessao, buscarSessao, listarTodasSessoesPorTurma, type Sessao } from '../../../shared/services/sessaoService';
import RevisaoNotasSessaoPage from '../../avaliacao/pages/RevisaoNotasSessaoPage';
import { buscarProblemasPorTurma } from '../../../shared/services/problemasService';
import { buscarMetricasDaTurma } from '../services/metricasTurmaService';
import type { MetricasSala } from '../types/salaGeral';
import SalaGeralIndicadores from '../components/SalaGeralIndicadores';
import { ChamadaPage } from '../../chamada/pages/ChamadaPage';
import SalaGeralPage from './SalaGeralPage';

vi.mock('../../../shared/services/turmaService');
vi.mock('../../../shared/services/chamadaService');
vi.mock('../../../shared/services/avaliacaoService');
vi.mock('../../../shared/services/sessaoService');
vi.mock('../../../shared/services/problemasService');
vi.mock('../services/metricasTurmaService');

const turma: TurmaResponseDTO = {
  id: 't1',
  nome: 'Turma de teste',
  nomeDisciplina: 'Engenharia de Software',
  professorNome: 'Professor de teste',
  codigoConvite: 'ABC123',
  dataInicioPeriodo: '2026-01-01',
  dataFimPeriodo: '2026-12-31',
  cargaHoraria: 60,
  ativa: true,
  bloqueada: false,
  pesoTutor: 100,
  pesoAutovaliacao: 0,
  pesoAvaliacaoPares: 0,
  autoavaliacao: false,
  avaliacaoPares: false,
  criacao: '2026-01-01T12:00:00Z',
};

const sessao: Sessao = {
  id: 's1',
  problemaId: 'p1',
  dataPlanejada: '2026-10-17',
  status: 'EM_ANDAMENTO',
  modeloAvaliacao: 'DIRETA',
  autoavaliacao: false,
  avaliacaoPares: false,
};
const sessaoAnterior = { ...sessao, id: 's0', status: 'CONCLUIDA', dataPlanejada: '2026-10-16' };

const metricasIniciais: MetricasSala = {
  mediaTurma: 8,
  presenca: 100,
  coberturaAvaliacao: 100,
  faltasJustificadas: 0,
  faltasNaoJustificadas: 0,
  sessoesConcluidas: 1,
  sessoesPlanejadas: 0,
  sessoesTotais: 2,
  alunos: 1,
  evolucao: [{ problemaId: 'p1', rotulo: 'Problema 1', nota: 8, sessoesComNota: 1 }],
  evolucaoPorSessao: [{
    sessaoId: 's1',
    dataPlanejada: '2026-10-17',
    problemaTitulo: 'Problema 1',
    nota: 8,
    alunosComNota: 1,
  }],
  mediasPorAluno: [8],
  criterios: [],
};
const metricasAtualizadas = { ...metricasIniciais, sessoesConcluidas: 2 };

describe('SalaGeralPage (navegação)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(turmaService.buscarPorId).mockResolvedValue(turma);
    vi.mocked(buscarMetricasDaTurma)
      .mockResolvedValueOnce(metricasIniciais)
      .mockResolvedValue(metricasAtualizadas);
    vi.mocked(chamadaService.listarPapeis).mockResolvedValue([]);
    vi.mocked(chamadaService.obterChamada).mockResolvedValue({
      sessaoId: 's1',
      turmaId: 't1',
      nomeTurma: turma.nome,
      dataPlanejada: sessao.dataPlanejada,
      participacoes: [],
    });
    vi.mocked(chamadaService.salvarChamada).mockResolvedValue(undefined);
    vi.mocked(listarTodasSessoesPorTurma).mockResolvedValue([sessaoAnterior, sessao]);
    vi.mocked(buscarSessao).mockResolvedValue(sessao);
    vi.mocked(buscarProblemasPorTurma).mockResolvedValue([{
      id: 'p1', titulo: 'Problema 1', dataInicio: '2026-01-01', dataFim: '2026-12-31',
    }]);
    vi.mocked(atualizarSessao).mockImplementation(async dados => {
      const atualizada = { ...sessao, status: dados.status };
      vi.mocked(listarTodasSessoesPorTurma).mockResolvedValue([sessaoAnterior, atualizada]);
      return atualizada;
    });
  });

  it('permite alternar do gráfico por problema para o gráfico por sessão', async () => {
    const user = userEvent.setup();
    render(<SalaGeralIndicadores metricas={metricasIniciais} />);

    expect(screen.getByRole('img', { name: /por problema em 1 problema/ })).toBeInTheDocument();
    await user.click(screen.getByRole('combobox', { name: 'Tipo de gráfico' }));
    await user.click(await screen.findByRole('option', { name: 'Evolução por sessão' }));
    expect(screen.getByRole('img', { name: /por sessão em 1 sessão/ })).toBeInTheDocument();
  });

  it('mantém o cartão visível quando a API ainda não envia métricas por sessão', async () => {
    const user = userEvent.setup();
    const metricasSemSerie: MetricasSala = { ...metricasIniciais };
    delete metricasSemSerie.evolucaoPorSessao;
    render(<SalaGeralIndicadores metricas={metricasSemSerie} />);

    await user.click(screen.getByRole('combobox', { name: 'Tipo de gráfico' }));
    await user.click(await screen.findByRole('option', { name: 'Evolução por sessão' }));

    expect(screen.getByText(/Os dados deste gráfico não estão disponíveis no momento/)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Tipo de gráfico' })).toBeInTheDocument();
  });

  it('exige o nome exato da turma para permitir o arquivamento', async () => {
    const user = userEvent.setup();
    vi.mocked(turmaService.arquivarTurma).mockResolvedValue(undefined);
    renderWithQueryClient(
      <MemoryRouter initialEntries={['/turmas/t1']}>
        <Routes>
          <Route path="/turmas/:turmaId" element={<SalaGeralPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(await screen.findByRole('button', { name: 'Configurações' }));
    await user.click(screen.getByRole('button', { name: 'Arquivar' }));

    const campoNome = screen.getByRole('textbox', { name: 'Nome da turma' });
    const botaoArquivar = screen.getByRole('button', { name: 'Arquivar turma' });
    expect(botaoArquivar).toBeDisabled();

    await user.type(campoNome, 'Nome incorreto');
    expect(botaoArquivar).toBeDisabled();
    expect(turmaService.arquivarTurma).not.toHaveBeenCalled();

    await user.clear(campoNome);
    await user.type(campoNome, turma.nome);
    expect(botaoArquivar).toBeEnabled();
    await user.click(botaoArquivar);

    await waitFor(() => {
      expect(turmaService.arquivarTurma).toHaveBeenCalledWith('t1');
    });
  });

  it('reutiliza o cache ao voltar à sala e atualiza as métricas após finalizar uma sessão', async () => {
    const user = userEvent.setup();
    const { queryClient } = renderWithQueryClient(
      <MemoryRouter initialEntries={['/turmas/t1']}>
        <Routes>
          <Route path="/turmas/:turmaId" element={<SalaGeralPage />} />
          <Route path="/turmas/:turmaId/sessao-atual" element={<ChamadaPage />} />
          <Route path="/turmas/:turmaId/sessoes/:sessaoId/revisao" element={<RevisaoNotasSessaoPage />} />
          <Route
            path="/turmas/:turmaId/sessoes"
            element={<Link to="/turmas/t1">Voltar à sala</Link>}
          />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole('region', { name: 'Análise geral da turma' });
    expect(screen.getByText('Sessões concluídas').parentElement).toHaveTextContent('1');
    expect(buscarMetricasDaTurma).toHaveBeenCalledTimes(1);
    expect(turmaService.buscarPorId).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('link', { name: 'Sessão Atual' }));
    await screen.findByText(/Chamada não registrada/);
    await user.click(screen.getByRole('link', { name: 'Geral' }));

    await screen.findByRole('region', { name: 'Análise geral da turma' });
    expect(buscarMetricasDaTurma).toHaveBeenCalledTimes(1);
    expect(turmaService.buscarPorId).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('link', { name: 'Sessão Atual' }));
    await screen.findByText(/Chamada não registrada/);
    await user.click(screen.getByRole('button', { name: 'Encerrar avaliação e revisar notas' }));
    await screen.findByRole('button', { name: 'Confirmar notas e concluir sessão' });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Confirmar notas e concluir sessão' })).toBeEnabled();
    });
    await user.click(screen.getByRole('button', { name: 'Confirmar notas e concluir sessão' }));
    await user.click(await screen.findByRole('link', { name: 'Voltar à sala' }));

    await waitFor(() => {
      expect(screen.getByText('Sessões concluídas').parentElement).toHaveTextContent('2');
    });
    expect(buscarMetricasDaTurma).toHaveBeenCalledTimes(2);
    expect(turmaService.buscarPorId).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(['turmas', 'metricas', 't1'])).toEqual(metricasAtualizadas);
  });

  it('retorna aos detalhes do aluno ao concluir a revisão iniciada pelo histórico', async () => {
    const user = userEvent.setup();
    vi.mocked(buscarSessao).mockResolvedValue({ ...sessao, status: 'CONCLUIDA' });
    vi.mocked(chamadaService.obterChamada).mockResolvedValue({
      sessaoId: 's1',
      turmaId: 't1',
      nomeTurma: turma.nome,
      dataPlanejada: sessao.dataPlanejada,
      participacoes: [{
        inscricaoAtiva: true,
        alunoId: 'a1',
        nome: 'Ana Costa',
        matricula: '20260101',
        presente: true,
        faltaJustificada: false,
      }],
    });
    vi.mocked(avaliacaoService.obterDecisaoNotas).mockResolvedValue({
      alunoId: 'a1',
      excluirAutoavaliacao: false,
      excluirAvaliacaoPares: false,
      notaTutor: 8,
      notaAutoavaliacao: null,
      notaAvaliacaoPares: null,
      notaSessaoFinal: 8,
      papelNome: null,
      bonusPapelMaximo: null,
      nivelAvaliacaoPapel: null,
      bonusPapel: null,
      notaTutorBase: 8,
      justificativaAutoavaliacao: null,
    });

    renderWithQueryClient(
      <MemoryRouter initialEntries={['/turmas/t1/sessoes/s1/revisao?alunoId=a1']}>
        <Routes>
          <Route
            path="/turmas/:turmaId/sessoes/:sessaoId/revisao"
            element={<RevisaoNotasSessaoPage />}
          />
          <Route
            path="/turmas/:turmaId/turma/alunos/:alunoId"
            element={<div data-testid="detalhes-aluno" />}
          />
        </Routes>
      </MemoryRouter>,
    );

    const concluir = await screen.findByRole('button', { name: 'Confirmar notas e concluir sessão' });
    await waitFor(() => expect(concluir).toBeEnabled());
    await user.click(concluir);

    expect(await screen.findByTestId('detalhes-aluno')).toBeInTheDocument();
  });
});
