import { screen } from '@testing-library/react';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { HomeTutorPage } from './HomeTutorPage';

const API_BASE = 'http://localhost:8080';

function renderPagina() {
  return renderWithQueryClient(
    <MemoryRouter initialEntries={['/home-tutor']}>
      <Routes>
        <Route path="/home-tutor" element={<HomeTutorPage />} />
        <Route path="/turmas/criar" element={<div data-testid="pagina-criar-turma" />} />
        <Route path="/turmas/:id" element={<div data-testid="pagina-ver-sala" />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('HomeTutorPage (Integração)', () => {

  it('exibe o estado vazio quando o tutor não possui turmas ativas', async () => {
    server.use(
      http.get(`${API_BASE}/api/turmas/minhas-turmas`, () =>
        HttpResponse.json({ content: [] })
      )
    );

    renderPagina();

    expect(await screen.findByText(/Você ainda não gerencia nenhuma sala/i)).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /criar nova sala/i }));

    expect(await screen.findByTestId('pagina-criar-turma')).toBeInTheDocument();
  });

  it('renderiza os cards de turma corretamente quando a API retorna dados', async () => {
    const mockTurmas = {
      content: [
        {
          id: 'turma-abc-123',
          nome: 'Engenharia de Software 2026.1',
          professorNome: 'Paulo',
          nomeDisciplina: 'Algoritmos',
          ativa: true,
        },
        {
          id: 'turma-def-456',
          nome: 'Sistemas Operacionais',
          professorNome: 'Paulo',
          nomeDisciplina: null,
          ativa: false,
        }
      ]
    };

    server.use(
      http.get(`${API_BASE}/api/turmas/minhas-turmas`, () =>
        HttpResponse.json(mockTurmas)
      )
    );

    const user = userEvent.setup();
    renderPagina();

    expect(await screen.findByText('Engenharia de Software 2026.1')).toBeInTheDocument();
    expect(screen.getByText('Sistemas Operacionais')).toBeInTheDocument();
    expect(screen.getByText('Inativa')).toBeInTheDocument();

    const botoesVerSala = screen.getAllByRole('button', { name: /ver sala/i });
    await user.click(botoesVerSala[0]);

    expect(await screen.findByTestId('pagina-ver-sala')).toBeInTheDocument();
  });

  it('mostra mensagem de erro caso a requisição falhe', async () => {
    // Força um erro de rede genérico
    server.use(
      http.get(`${API_BASE}/api/turmas/minhas-turmas`, () =>
        HttpResponse.error()
      )
    );

    renderPagina();

    // Ao invés de checar a string exata (que pode variar dependendo do Axios/Fetch),
    // checamos se o componente <Alert> apareceu na tela.
    const alertElement = await screen.findByRole('alert');
    expect(alertElement).toBeInTheDocument();
  });
});
