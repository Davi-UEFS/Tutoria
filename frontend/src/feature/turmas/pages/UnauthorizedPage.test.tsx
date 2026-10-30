import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { UnauthorizedPage } from '../../../shared/pages/UnauthorizedPage';

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={['/unauthorized']}>
      <Routes>
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/home-tutor" element={<div data-testid="pagina-home-tutor" />} />
        <Route path="/home" element={<div data-testid="pagina-home-aluno" />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('UnauthorizedPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renderiza a mensagem de acesso não autorizado', () => {
    renderPagina();
    expect(screen.getByText('Acesso Não Autorizado')).toBeInTheDocument();
  });

  it('redirecciona para /home-tutor se o utilizador for TUTOR', async () => {
    localStorage.setItem('@user', JSON.stringify({ tipo: 'TUTOR' }));
    
    const user = userEvent.setup();
    renderPagina();

    const botaoVoltar = screen.getByRole('button', { name: /voltar para a página inicial/i });
    await user.click(botaoVoltar);

    expect(await screen.findByTestId('pagina-home-tutor')).toBeInTheDocument();
  });

  it('redirecciona para /home se o utilizador for ALUNO ou não houver dados', async () => {
    localStorage.setItem('@user', JSON.stringify({ tipo: 'ALUNO' }));
    
    const user = userEvent.setup();
    renderPagina();

    const botaoVoltar = screen.getByRole('button', { name: /voltar para a página inicial/i });
    await user.click(botaoVoltar);

    expect(await screen.findByTestId('pagina-home-aluno')).toBeInTheDocument();
  });
});