import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import SalaGeralPage from './SalaGeralPage';

const API_BASE = 'http://localhost:8080';

function handlersResumoVazio() {
  return [
    http.get(`${API_BASE}/api/turmas/123`, () => HttpResponse.json({
      id: '123',
      nome: 'Turma de teste',
      dataInicioPeriodo: '2026-01-01',
      ativa: true,
      codigoConvite: null,
    })),
    http.get(`${API_BASE}/api/turmas/123/sessoes`, () => HttpResponse.json({
      content: [],
      totalPages: 0,
      totalElements: 0,
      number: 0,
      size: 100,
    })),
    http.get(`${API_BASE}/api/turmas/123/problemas`, () => HttpResponse.json([])),
    http.get(`${API_BASE}/api/turmas/123/alunos`, () => HttpResponse.json({
      content: [],
      totalPages: 0,
      totalElements: 0,
      number: 0,
      size: 100,
    })),
    http.get(`${API_BASE}/api/turmas/123/configuracao-avaliacao`, () => HttpResponse.json([])),
  ];
}

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={['/turmas/123']}>
      <Routes>
        <Route path="/turmas/:turmaId" element={<SalaGeralPage />} />
        <Route path="/turmas/:turmaId/:secao" element={<SalaGeralPage />} />
        <Route path="/turmas/:turmaId/editar" element={<div data-testid="pagina-editar" />} />
        <Route path="/home-tutor" element={<div data-testid="pagina-home" />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  server.use(...handlersResumoVazio());
});

describe('SalaGeralPage configurações da turma', () => {
  it('destaca a aba correspondente à seção selecionada', async () => {
    server.use(
      http.get(`${API_BASE}/api/turmas/123`, () =>
        HttpResponse.json({
          id: '123',
          nome: 'Turma de teste',
          dataInicioPeriodo: '2026-01-01',
          ativa: true,
          codigoConvite: null,
        })
      )
    );

    renderPagina();
    await screen.findByRole('heading', { name: 'Turma de teste' });

    const abas = screen.getByRole('navigation', { name: 'Seções da turma' });
    expect(within(abas).getByRole('link', { name: 'Geral' })).toHaveAttribute('aria-current', 'page');
    expect(within(abas).getByRole('link', { name: 'Geral' })).toHaveClass('aba--ativa');

    fireEvent.click(within(abas).getByRole('link', { name: 'Problemas' }));

    expect(await within(abas).findByRole('link', { name: 'Problemas' })).toHaveAttribute('aria-current', 'page');
    expect(within(abas).getByRole('link', { name: 'Problemas' })).toHaveClass('aba--ativa');
    expect(within(abas).getByRole('link', { name: 'Geral' })).not.toHaveClass('aba--ativa');
  });

  it('exibe estados vazios quando a API ainda não tem sessões nem avaliações', async () => {
    server.use(
      http.get(`${API_BASE}/api/turmas/123`, () =>
        HttpResponse.json({
          id: '123',
          nome: 'Turma de teste',
          dataInicioPeriodo: '2026-01-01',
          ativa: true,
          codigoConvite: null,
        })
      )
    );

    renderPagina();
    await screen.findByRole('heading', { name: 'Turma de teste' });

    expect(screen.getByRole('region', { name: 'Análise geral da turma' })).toBeInTheDocument();
    expect(screen.getByText('Ainda não há avaliações concluídas para comparar os problemas.')).toBeInTheDocument();
    expect(screen.getByText('A distribuição aparecerá após as primeiras avaliações.')).toBeInTheDocument();
    expect(screen.getByText('Ainda não há notas de critérios disponíveis.')).toBeInTheDocument();
    expect(screen.getByText('Ainda não há sessões cadastradas nesta turma.')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(2);
  });

  it('calcula os indicadores usando chamadas e avaliações retornadas pela API', async () => {
    server.use(
      http.get(`${API_BASE}/api/turmas/123/sessoes`, () => HttpResponse.json({
        content: [
          {
            id: 'sessao-1',
            problemaId: 'problema-1',
            dataPlanejada: '2026-04-01',
            status: 'CONCLUIDA',
            autoavaliacao: false,
            avaliacaoPares: false,
          },
          {
            id: 'sessao-2',
            problemaId: 'problema-1',
            dataPlanejada: '2026-04-08',
            status: 'PLANEJADA',
            autoavaliacao: false,
            avaliacaoPares: false,
          },
        ],
        totalPages: 1,
        totalElements: 2,
        number: 0,
        size: 100,
      })),
      http.get(`${API_BASE}/api/turmas/123/problemas`, () => HttpResponse.json([
        { id: 'problema-1', titulo: 'Problema de análise', dataInicio: '2026-04-01', dataFim: '2026-04-15' },
      ])),
      http.get(`${API_BASE}/api/turmas/123/alunos`, () => HttpResponse.json({
        content: [
          { id: 'aluno-1', nome: 'Ana', fotoPerfilUrl: null, matricula: '1' },
          { id: 'aluno-2', nome: 'Beto', fotoPerfilUrl: null, matricula: '2' },
        ],
        totalPages: 1,
        totalElements: 2,
        number: 0,
        size: 100,
      })),
      http.get(`${API_BASE}/api/turmas/123/configuracao-avaliacao`, () => HttpResponse.json([
        { criterioModeloId: 'criterio-1', nome: 'Participação', descricao: '', peso: 10, rubricas: [] },
      ])),
      http.get(`${API_BASE}/api/chamada/sessao-1`, () => HttpResponse.json({
        sessaoId: 'sessao-1',
        turmaId: '123',
        nomeTurma: 'Turma de teste',
        dataPlanejada: '2026-04-01',
        participacoes: [
          {
            alunoId: 'aluno-1',
            nome: 'Ana',
            matricula: '1',
            presente: true,
            faltaJustificada: false,
          },
          {
            alunoId: 'aluno-2',
            nome: 'Beto',
            matricula: '2',
            presente: false,
            faltaJustificada: true,
          },
        ],
      })),
      http.get(`${API_BASE}/api/sessoes/sessao-1/avaliacoes/aluno-1`, () => HttpResponse.json({
        sessaoId: 'sessao-1',
        alunoId: 'aluno-1',
        presente: true,
        itens: [{
          criterioModeloId: 'criterio-1',
          nivelOrdem: 2,
          percentual: 62,
          pesoCriterioMomento: 10,
          valorCalculado: 0.62,
        }],
        notaTutorSessao: 8.4,
        papelNome: null,
        notaFixaPapel: null,
        notaComPapel: 8.4,
      }))
    );

    renderPagina();
    await screen.findByRole('heading', { name: 'Turma de teste' });

    expect(await screen.findAllByText('8,40')).toHaveLength(2);
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('Sessões concluídas')).toBeInTheDocument();
    expect(screen.getByText('Alunos ativos na turma')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Evolução das notas médias em 1 problemas' })).toBeInTheDocument();
    expect(screen.getByText('Participação')).toBeInTheDocument();
    expect(screen.getByText('62%')).toBeInTheDocument();
    expect(screen.getByText(/0 faltas sem justificativa e 1 justificada/)).toBeInTheDocument();
  });

  it('exibe ações para editar e excluir a turma', async () => {
    server.use(
      http.get(`${API_BASE}/api/turmas/123`, () =>
        HttpResponse.json({
          id: '123',
          nome: 'Turma de teste',
          dataInicioPeriodo: '2026-01-01',
          ativa: true,
          codigoConvite: null,
        })
      )
    );

    renderPagina();
    await screen.findByRole('heading', { name: 'Turma de teste' });
    fireEvent.click(screen.getByRole('button', { name: /configurações/i }));

    const botaoEditar = await screen.findByRole('button', { name: 'Editar' });
    expect(screen.getByRole('button', { name: 'Excluir' })).toBeInTheDocument();
    fireEvent.click(botaoEditar);
    expect(await screen.findByTestId('pagina-editar')).toBeInTheDocument();
  });

  it('avisa que o arquivamento não pode ser revertido e arquiva após confirmação', async () => {
    let solicitouArquivamento = false;
    server.use(
      http.get(`${API_BASE}/api/turmas/123`, () =>
        HttpResponse.json({
          id: '123',
          nome: 'Turma de teste',
          dataInicioPeriodo: '2026-01-01',
          ativa: true,
          codigoConvite: null,
        })
      ),
      http.delete(`${API_BASE}/api/turmas/123`, () => {
        solicitouArquivamento = true;
        return new HttpResponse(null, { status: 204 });
      })
    );

    renderPagina();
    await screen.findByRole('heading', { name: 'Turma de teste' });
    fireEvent.click(screen.getByRole('button', { name: /configurações/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }));

    const dialog = await screen.findByRole('dialog', { name: /arquivar turma/i });
    expect(within(dialog).getByText(/não será possível recuperá-la/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /arquivar turma/i }));

    expect(await screen.findByTestId('pagina-home')).toBeInTheDocument();
    expect(solicitouArquivamento).toBe(true);
  });
});
