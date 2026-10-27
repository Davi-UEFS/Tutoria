import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TurmaCardComponent } from './TurmaCardComponent';
import type { Turma } from './TurmaCardComponent';

describe('TurmaCardComponent', () => {
  const mockTurmaAtiva: Turma = {
    id: 'turma-123',
    nome: 'Engenharia de Software 2026.1',
    tutor: 'Prof. Adalberto',
    disciplina: 'Problema 1: O Início',
    status: 'Ativa',
  };

  const mockTurmaInativa: Turma = {
    id: 'turma-456',
    nome: 'Sistemas Operacionais',
    tutor: 'Profa. Maria',
    disciplina: 'Geral',
    status: 'Finalizado',
  };

  it('renderiza os dados de uma turma ativa corretamente', () => {
    render(<TurmaCardComponent turma={mockTurmaAtiva} onVerSala={() => {}} />);

    expect(screen.getByText('Engenharia de Software 2026.1')).toBeInTheDocument();
    expect(screen.getByText(/Prof\. Adalberto/i)).toBeInTheDocument();
    expect(screen.getByText(/Problema 1: O Início/i)).toBeInTheDocument();
    expect(screen.getByText('Ativa')).toBeInTheDocument();
  });

  it('renderiza os dados de uma turma inativa corretamente', () => {
    render(<TurmaCardComponent turma={mockTurmaInativa} onVerSala={() => {}} />);

    expect(screen.getByText('Sistemas Operacionais')).toBeInTheDocument();
    expect(screen.getByText('Inativa')).toBeInTheDocument(); // Baseado no StatusBadge
  });

  it('chama a função onVerSala com o ID correto ao clicar no botão', async () => {
    const onVerSalaMock = vi.fn();
    const user = userEvent.setup();

    render(<TurmaCardComponent turma={mockTurmaAtiva} onVerSala={onVerSalaMock} />);

    const botao = screen.getByRole('button', { name: /ver sala/i });
    await user.click(botao);

    expect(onVerSalaMock).toHaveBeenCalledTimes(1);
    expect(onVerSalaMock).toHaveBeenCalledWith('turma-123');
  });
});