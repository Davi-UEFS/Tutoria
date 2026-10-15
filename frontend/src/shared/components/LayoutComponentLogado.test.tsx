import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LayoutComponentLogado from './LayoutComponentLogado';

describe('LayoutComponentLogado', () => {
  beforeEach(() => {
    localStorage.setItem('@user', JSON.stringify({ nome: 'Professora', tipo: 'TUTOR' }));
  });

  it('redireciona Minhas turmas do menu lateral para a lista do tutor', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/inicio']}>
        <Routes>
          <Route element={<LayoutComponentLogado />}>
            <Route path="/inicio" element={<div>Página inicial</div>} />
            <Route path="/home-tutor" element={<div data-testid="minhas-turmas-tutor" />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByText('Professora'));
    await user.click(await screen.findByText('Minhas turmas'));

    expect(await screen.findByTestId('minhas-turmas-tutor')).toBeInTheDocument();
  });
});
