import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SessaoCard } from './SessaoCard';
import type { Sessao } from '../services/sessaoService';

describe('SessaoCard', () => {
    const mockSessao: Sessao = {
        id: '1',
        problemaId: 'p-1',
        dataPlanejada: '2026-10-14T14:00:00Z',
        status: 'PLANEJADA',
        autoavaliacao: true,
        avaliacaoPares: false
    };

    it('renderiza os dados da sessão corretamente', () => {
        const onEditMock = vi.fn();
        const onDeleteMock = vi.fn();

        render(
            <SessaoCard 
                sessao={mockSessao} 
                titulo="Sessão 02" 
                nomeProblema="Problema Complexo"
                onEdit={onEditMock}
                onDelete={onDeleteMock}
            />
        );

        expect(screen.getByText('Sessão 02')).toBeInTheDocument();
        expect(screen.getByText('Problema Complexo')).toBeInTheDocument();
        expect(screen.getByText('PLANEJADA')).toBeInTheDocument();
        // O mês deve ser formatado (Ex: OUT para Outubro)
        expect(screen.getByText(/OUT/i)).toBeInTheDocument();
        expect(screen.getByText('14')).toBeInTheDocument();
    });
});