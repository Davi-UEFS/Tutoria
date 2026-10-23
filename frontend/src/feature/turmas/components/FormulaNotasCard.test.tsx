
import { render, screen } from '@testing-library/react';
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
});
