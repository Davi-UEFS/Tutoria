import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import SessoesPage from './sessoesPage'; // Ajuste conforme o nome exportado
import { listarSessoesPorTurma } from '../services/sessaoService';
import { buscarProblemasPorTurma } from '../services/problemaService';
import { turmaService } from '../services/turmaService';

// Mocks dos Serviços
vi.mock('../services/sessaoService');
vi.mock('../services/problemaService');
vi.mock('../services/turmaService');

describe('SessoesPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        
        // Simular o retorno das APIs
        (listarSessoesPorTurma as any).mockResolvedValue({ content: [] });
        (buscarProblemasPorTurma as any).mockResolvedValue([]);
        (turmaService.buscarPorId as any).mockResolvedValue({ id: '1', nome: 'Engenharia de Software' });
    });

    it('deve renderizar o ecrã de carregamento e depois os dados da turma', async () => {
        render(
            <MemoryRouter initialEntries={['/turmas/1/sessoes']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessoes" element={<SessoesPage />} />
                </Routes>
            </MemoryRouter>
        );

        // Deve renderizar o CircularProgress inicialmente
        expect(screen.getByRole('progressbar')).toBeInTheDocument();

        // Após carregar, deve exibir o nome da Turma
        await waitFor(() => {
            expect(screen.getByText('Engenharia de Software')).toBeInTheDocument();
        });

        // Como mockamos as sessões vazias, deve mostrar a mensagem de fallback
        expect(screen.getByText('Nenhuma sessão encontrada.')).toBeInTheDocument();
    });
});