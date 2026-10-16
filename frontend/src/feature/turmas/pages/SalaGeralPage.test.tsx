import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import SalaGeralPage from './SalaGeralPage';

const API_BASE = 'http://localhost:8080';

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

  it('não exibe métricas fictícias e informa que o conteúdo será adicionado depois', async () => {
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

    expect(screen.getByRole('region', { name: 'Conteúdo futuro da sala' })).toHaveTextContent(
      'Indicadores, gráficos de evolução e distribuição de desempenho serão adicionados posteriormente.'
    );
    expect(screen.queryByText('8,4')).not.toBeInTheDocument();
    expect(screen.queryByText('96%')).not.toBeInTheDocument();
    expect(screen.queryByText('12')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /gerar relatório/i })).not.toBeInTheDocument();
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
