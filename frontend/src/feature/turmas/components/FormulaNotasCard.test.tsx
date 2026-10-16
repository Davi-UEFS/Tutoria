import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { FormulaNotasCard } from './FormulaNotasCard';
import type { ModeloOption } from './FormulaNotasCard';

describe('FormulaNotasCard', () => {
  const mockModelosDisponiveis: ModeloOption[] = [
    {
      id: 'mod-1',
      nome: 'Modelo Customizado',
      codigoDisciplina: 'EXA123',
      criterios: [
        { id: 'crit-1', nome: 'Apresentação', pesoPadrao: 40, descricao: 'Desc 1' },
        { id: 'crit-2', nome: 'Relatório', pesoPadrao: 60, descricao: 'Desc 2' },
      ],
    },
  ];

  const defaultProps = {
    modeloBase: '',
    pesos: { assiduidade: 60, discussao: 20, contribuicao: 20, progresso: 0 },
    modelosDisponiveis: mockModelosDisponiveis,
    onModeloBaseChange: vi.fn(),
    onPesoChange: vi.fn(),
  };

  it('renderiza os pesos fixos padrão quando nenhum modelo é selecionado', () => {
    render(<FormulaNotasCard {...defaultProps} />);

    expect(screen.getByText('Assiduidade')).toBeInTheDocument();
    expect(screen.getByText('Discussão')).toBeInTheDocument();
    expect(screen.getByText('Contribuição')).toBeInTheDocument();
    expect(screen.getByText('Progresso')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('renderiza dinamicamente os critérios quando um modelo base é passado', () => {
    render(
      <FormulaNotasCard
        {...defaultProps}
        modeloBase="mod-1"
        pesos={{ 'crit-1': 40, 'crit-2': 60 }}
      />
    );

    expect(screen.queryByText('Assiduidade')).not.toBeInTheDocument();
    expect(screen.getByText('Apresentação')).toBeInTheDocument();
    expect(screen.getByText('Relatório')).toBeInTheDocument();
    expect(screen.getByText('Desc 1')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('chama onPesoChange ao alterar um input de peso', () => {
    const onPesoChangeMock = vi.fn();
    render(<FormulaNotasCard {...defaultProps} onPesoChange={onPesoChangeMock} />);

    const inputAssiduidade = screen.getByDisplayValue('60');
    
    // Dispara a mudança direta no input controlado sem depender da concatenação do userEvent
    fireEvent.change(inputAssiduidade, { target: { value: '50' } });

    expect(onPesoChangeMock).toHaveBeenCalledWith('assiduidade', 50);
  });

  it('bloqueia pesos fora do intervalo, preserva decimais e oferece setas de um em um', () => {
    const onPesoChangeMock = vi.fn();
    render(<FormulaNotasCard {...defaultProps} onPesoChange={onPesoChangeMock} />);

    const inputPeso = screen.getByRole('spinbutton', { name: 'Peso Assiduidade' });
    expect(inputPeso).toHaveAttribute('min', '0');
    expect(inputPeso).toHaveAttribute('max', '100');
    expect(inputPeso).toHaveAttribute('step', 'any');

    fireEvent.change(inputPeso, { target: { value: '-1' } });
    fireEvent.change(inputPeso, { target: { value: '101' } });
    expect(onPesoChangeMock).not.toHaveBeenCalled();

    fireEvent.change(inputPeso, { target: { value: '12.5' } });
    expect(onPesoChangeMock).toHaveBeenCalledWith('assiduidade', 12.5);

    fireEvent.click(screen.getByRole('button', { name: 'Aumentar peso Assiduidade' }));
    expect(onPesoChangeMock).toHaveBeenLastCalledWith('assiduidade', 61);
    fireEvent.click(screen.getByRole('button', { name: 'Diminuir peso Assiduidade' }));
    expect(onPesoChangeMock).toHaveBeenLastCalledWith('assiduidade', 59);
  });
});