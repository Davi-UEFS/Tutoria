import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SessaoCard } from '../../../shared/components/SessaoCard';
import type { Sessao } from '../../../shared/services/sessaoService';

// Mock do menu de opções, já que é um subcomponente
vi.mock('../../../shared/components/SessaoOptionsMenu', () => ({
    SessaoOptionsMenu: () => <div data-testid="options-menu-mock" />
}));

describe('SessaoCard Component', () => {
    const mockSessao: Sessao = {
        id: '123',
        problemaId: 'p1',
        dataPlanejada: '2026-10-16',
        status: 'EM_ANDAMENTO',
        autoavaliacao: false,
        avaliacaoPares: false
    };

    it('deve exibir corretamente o título, problema e data formatada', () => {
        render(
            <SessaoCard 
                sessao={mockSessao} 
                titulo="Sessão 01" 
                nomeProblema="Problema de Teste" 
                onEdit={vi.fn()} 
                onDelete={vi.fn()} 
            />
        );

        expect(screen.getByText('Sessão 01')).toBeInTheDocument();
        expect(screen.getByText('Problema de Teste')).toBeInTheDocument();
        expect(screen.getByText('Em andamento')).toBeInTheDocument();
        // Verifica o dia extraído da data (no formato UTC)
        expect(screen.getByText('16')).toBeInTheDocument(); 
        expect(screen.queryByTestId('options-menu-mock')).not.toBeInTheDocument();
    });

    it('deve exibir a sessão concluída com o rótulo traduzido', () => {
        render(
            <SessaoCard
                sessao={{ ...mockSessao, status: 'CONCLUIDA' }}
                titulo="Sessão 01"
                onEdit={vi.fn()}
                onDelete={vi.fn()}
            />
        );

        expect(screen.getByText('Concluída')).toBeInTheDocument();
        expect(screen.getByTestId('options-menu-mock')).toBeInTheDocument();
    });
});
