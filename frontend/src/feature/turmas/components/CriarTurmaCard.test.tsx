import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { CriarTurmaCard } from './CriarTurmaCard';

describe('CriarTurmaCard', () => {
  it('renderiza as informações correctamente', () => {
    render(<CriarTurmaCard onCriar={vi.fn()} />);

    expect(screen.getByText('Criar Nova Turma')).toBeInTheDocument();
    expect(
      screen.getByText('Configure dados da turma, problemas e fórmulas de notas.')
    ).toBeInTheDocument();
  });

  it('dispara a função onCriar ao ser clicado', async () => {
    const onCriarMock = vi.fn();
    const user = userEvent.setup();

    render(<CriarTurmaCard onCriar={onCriarMock} />);

    // O card todo é clicável
    const card = screen.getByText('Criar Nova Turma').closest('.MuiCard-root');
    
    if (card) {
      await user.click(card);
    }

    expect(onCriarMock).toHaveBeenCalledTimes(1);
  });
});