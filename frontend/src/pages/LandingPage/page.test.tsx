import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

import LandingPage from './page';

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route
          path="/login"
          element={<div data-testid="pagina-login" />}
        />

        <Route
          path="/cadastro"
          element={<div data-testid="pagina-cadastro" />}
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('LandingPage (Integração)', () => {
  it('deve navegar para cadastro ao clicar no botão do Hero', async () => {
    const user = userEvent.setup();

    renderPagina();

    const botoesCadastro = screen.getAllByRole('button', {
      name: /comece agora/i,
    });

    const botaoHero = botoesCadastro[0];

    await user.click(botaoHero);

    expect(
      await screen.findByTestId('pagina-cadastro')
    ).toBeInTheDocument();
  });

  it('deve navegar para login ao clicar em Entrar no Header', async () => {
    const user = userEvent.setup();

    renderPagina();

    const botaoEntrar = screen.getByRole('button', {
      name: /entrar/i,
    });

    await user.click(botaoEntrar);

    expect(
      await screen.findByTestId('pagina-login')
    ).toBeInTheDocument();
  });

  it('deve abrir o menu lateral', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', {
        name: /abrir menu/i,
      })
    );

    expect(
      await screen.findByRole('button', {
        name: /fechar menu/i,
      })
    ).toBeInTheDocument();
  });

  it('deve fechar o menu lateral', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', {
        name: /abrir menu/i,
      })
    );

    const botaoFechar = await screen.findByRole('button', {
      name: /fechar menu/i,
    });

    await user.click(botaoFechar);

    await waitFor(() => {
      expect(
        screen.queryByRole('button', {
          name: /fechar menu/i,
        })
      ).not.toBeInTheDocument();
    });
  });
});
