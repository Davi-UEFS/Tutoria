
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { CriarTurmaPage } from './CriarTurmaPage';

import userEvent from '@testing-library/user-event';

const API_BASE = 'http://localhost:8080';

function renderPagina() {
  return render(
      <MemoryRouter initialEntries={['/turmas/criar']}>
        <Routes>
          <Route path="/turmas/criar" element={<CriarTurmaPage />} />
          <Route path="/home-tutor" element={<div data-testid="pagina-home-tutor" />} />
        </Routes>
      </MemoryRouter>
  );
}

function renderEdicao() {
    return render(
        <MemoryRouter initialEntries={['/turmas/123/editar']}>
            <Routes>
                <Route
                    path="/turmas/:turmaId/editar"
                    element={<CriarTurmaPage />}
                />
                <Route
                    path="/turmas/:turmaId"
                    element={<div data-testid="pagina-sala" />}
                />
            </Routes>
        </MemoryRouter>
    );
}

describe('CriarTurmaPage (Integração)', () => {
  beforeEach(() => {
    server.use(
        http.get(`${API_BASE}/api/modelos`, () => {
          return HttpResponse.json([]);
        })
    );
  });

  it('impede carga horária negativa ao criar turma', () => {
    renderPagina();

    const campoCargaHoraria = screen.getByPlaceholderText('60');

    expect(campoCargaHoraria).toHaveAttribute('min', '1');
    fireEvent.change(campoCargaHoraria, { target: { value: '-10' } });

    expect(campoCargaHoraria).toHaveValue(null);
  });
it('carrega os dados existentes e envia as alterações da turma', async () => {
  let bodyEnviado: unknown;
  server.use(
    http.get(`${API_BASE}/api/turmas/123`, () =>
      HttpResponse.json({
        id: '123',
        nome: 'Turma atual',
        nomeDisciplina: 'Engenharia de Software',
        dataInicioPeriodo: '2026-01-10',
        dataFimPeriodo: '2026-06-20',
        cargaHoraria: 80,
        pesoTutor: 0.5,
        pesoAutovaliacao: 0.3,
        pesoAvaliacaoPares: 0.2,
        autoavaliacao: false,
        avaliacaoPares: true,
        ativa: true,
      })
    ),
    http.get(`${API_BASE}/api/turmas/123/configuracao-avaliacao`, () =>
      HttpResponse.json([])
    ),
    http.put(`${API_BASE}/api/turmas/123`, async ({ request }) => {
      bodyEnviado = await request.json();
      return HttpResponse.json({ id: '123' });
    })
  );

  const user = userEvent.setup();
  renderEdicao();

  expect(await screen.findByDisplayValue('Turma atual')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Engenharia de Software')).toBeInTheDocument();
  expect(screen.getByDisplayValue('80')).toBeInTheDocument();
  expect(screen.getByDisplayValue('2026-01-10')).toBeInTheDocument();
  expect(screen.getByDisplayValue('50')).toBeInTheDocument();
  expect(screen.getByDisplayValue('30')).toBeInTheDocument();
  expect(screen.getByDisplayValue('20')).toBeInTheDocument();
  expect(screen.queryByText('Problemas trabalhados')).not.toBeInTheDocument();

  await user.clear(screen.getByPlaceholderText('EX: Turma 2026.1 - Algoritmos I'));
  await user.type(screen.getByPlaceholderText('EX: Turma 2026.1 - Algoritmos I'), 'Turma atualizada');
  await user.click(screen.getByRole('button', { name: /salvar alterações/i }));

  expect(await screen.findByTestId('pagina-sala')).toBeInTheDocument();
  expect(bodyEnviado).toMatchObject({
    nome: 'Turma atualizada',
    nomeDisciplina: 'Engenharia de Software',
    dataInicioPeriodo: '2026-01-10',
    dataFimPeriodo: '2026-06-20',
    cargaHoraria: 80,
    pesoTutor: 50,
    pesoAutovaliacao: 30,
    pesoAvaliacaoPares: 20,
    autoavaliacao: false,
    avaliacaoPares: true,
    ativa: true,
  });
});
});
