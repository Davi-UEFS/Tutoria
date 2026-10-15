import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { ProblemaCard } from './ProblemaCard';

describe('ProblemaCard', () => {
  const mockProblema = {
    id: 1,
    nome: 'Problema 01: O Início',
    inicio: '2026-10-01',
    fim: '2026-10-15',
  };

  it('renderiza os dados do problema correctamente', () => {
    render(
      <ProblemaCard
        problema={mockProblema}
        podeRemover={true}
        onRemover={vi.fn()}
        onAlterar={vi.fn()}
      />
    );

    expect(screen.getByText('Problema 01: O Início')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2026-10-01')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2026-10-15')).toBeInTheDocument();
  });

  it('exibe e dispara a acção do botão de remover se podeRemover for true', async () => {
    const onRemoverMock = vi.fn();
    const user = userEvent.setup();

    render(
      <ProblemaCard
        problema={mockProblema}
        podeRemover={true}
        onRemover={onRemoverMock}
        onAlterar={vi.fn()}
      />
    );

    const btnRemover = screen.getByRole('button', { name: /remover problema/i });
    expect(btnRemover).toBeInTheDocument();

    await user.click(btnRemover);
    expect(onRemoverMock).toHaveBeenCalledWith(1);
  });

  it('não exibe o botão de remover se podeRemover for false', () => {
    render(
      <ProblemaCard
        problema={mockProblema}
        podeRemover={false}
        onRemover={vi.fn()}
        onAlterar={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /remover problema/i })).not.toBeInTheDocument();
  });

  it('chama onAlterar ao modificar a data de início ou fim', () => {
    const onAlterarMock = vi.fn();
    
    render(
      <ProblemaCard
        problema={mockProblema}
        podeRemover={false}
        onRemover={vi.fn()}
        onAlterar={onAlterarMock}
      />
    );

    const inputInicio = screen.getByDisplayValue('2026-10-01');
    fireEvent.change(inputInicio, { target: { value: '2026-10-05' } });

    expect(onAlterarMock).toHaveBeenCalledWith(1, 'inicio', '2026-10-05');
  });
});