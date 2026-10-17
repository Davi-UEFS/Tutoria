
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { CriarTurmaPage } from './CriarTurmaPage';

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
});
