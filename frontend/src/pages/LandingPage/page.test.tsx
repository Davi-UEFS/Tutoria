import {
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { describe, it, expect } from 'vitest';

import {
  MemoryRouter,
  Routes,
  Route,
} from 'react-router-dom';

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

    // 0 = Header, 1 = HeroSection, 2 = NavDrawer
    const botoescomecaragora = [0, 1];

    const hero = document.querySelector('#inicio');

            // Busca todos os botões "Comece agora" visíveis no DOM
            // Pelo que vi, o JSDOM não enxerga CSS, então fica tudo renderizado, mesmo que devesse estar ocultado.
            const botoesCadastro = await screen.findAllByRole('button', { name: /Comece agora/i });

    await user.click(botaoLogin);

    expect(
      await screen.findByTestId('pagina-login')
    ).toBeInTheDocument();
  });

  it('deve navegar para login ao clicar em Entrar no Header', async () => {
    const user = userEvent.setup();

    renderPagina();

    const botoesEntrar = screen.getAllByRole(
      'button',
      {
        name: /entrar/i,
      }
    );

<<<<<<< HEAD
    it('deve navegar para a tela de login ao clicar no botão do header', async ()  => {
        const user = userEvent.setup();
        renderPagina();

        const botaoEntrar = await screen.getByRole('button', { name: /Entrar/i });
        await user.click(botaoEntrar);
=======
    await user.click(botoesEntrar[0]);

    expect(
      await screen.findByTestId('pagina-login')
    ).toBeInTheDocument();
  });

  it('deve abrir o menu lateral ao clicar no botão hamburguer', async () => {
    const user = userEvent.setup();
>>>>>>> 0818a7a (fix: update test and errors)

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

    const botaoFechar = await screen.findByRole(
      'button',
      {
        name: /fechar menu/i,
      }
    );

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