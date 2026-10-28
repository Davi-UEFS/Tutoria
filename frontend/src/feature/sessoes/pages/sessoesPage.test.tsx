import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import SessoesPage from './sessoesPage'; // Ajuste conforme o nome exportado
import { listarSessoesPorTurma } from '../../../shared/services/sessaoService';
import { buscarProblemasPorTurma } from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';
import { chamadaService } from '../../../shared/services/chamadaService';
import { avaliacaoService } from '../../../shared/services/avaliacaoService';

// Mocks dos Serviços
vi.mock('../../../shared/services/sessaoService');
vi.mock('../../../shared/services/problemasService');
vi.mock('../../../shared/services/turmaService');
vi.mock('../../../shared/services/chamadaService');
vi.mock('../../../shared/services/avaliacaoService');

describe('SessoesPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        
        // Simular o retorno das APIs
        (listarSessoesPorTurma as any).mockResolvedValue({ content: [] });
        (buscarProblemasPorTurma as any).mockResolvedValue([
            { id: 'p1', titulo: 'Problema 1', dataInicio: '2026-01-01', dataFim: '2026-12-31' }
        ]);
        (turmaService.buscarPorId as any).mockResolvedValue({ id: '1', nome: 'Engenharia de Software' });
        (chamadaService.obterChamada as any).mockResolvedValue({
            sessaoId: 's1',
            turmaId: '1',
            nomeTurma: 'Engenharia de Software',
            dataPlanejada: '2026-10-17',
            participacoes: [{
                alunoId: 'a1',
                nome: 'Aluna Exemplo',
                matricula: '2026001',
                presente: true,
                papelId: 'papel1',
                papelNome: 'Coordenadora',
                observacaoIndividual: 'Contribuiu na discussão',
            }],
        });
        (avaliacaoService.buscarCriteriosDaTurma as any).mockResolvedValue([{
            criterioModeloId: 'c1',
            nome: 'Participação',
            descricao: '',
            peso: 10,
            rubricas: [],
        }]);
        (avaliacaoService.obterAvaliacao as any).mockResolvedValue({
            sessaoId: 's1',
            alunoId: 'a1',
            presente: true,
            itens: [{
                criterioModeloId: 'c1',
                nivelOrdem: 3,
                percentual: 80,
                pesoCriterioMomento: 10,
                valorCalculado: 0.8,
            }],
            notaTutorSessao: 8,
            papelNome: 'Coordenadora',
            notaFixaPapel: 2,
            notaComPapel: 8.4,
        });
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

    it('permite ver presença, papel, observação e notas de uma sessão concluída', async () => {
        (listarSessoesPorTurma as any).mockResolvedValue({
            content: [{
                id: 's1',
                problemaId: 'p1',
                dataPlanejada: '2026-10-17',
                status: 'CONCLUIDA',
                autoavaliacao: false,
                avaliacaoPares: false,
            }],
        });
        (buscarProblemasPorTurma as any).mockResolvedValue([{ id: 'p1', titulo: 'Problema 1' }]);

        render(
            <MemoryRouter initialEntries={['/turmas/1/sessoes']}>
                <Routes>
                    <Route path="/turmas/:turmaId/sessoes" element={<SessoesPage />} />
                </Routes>
            </MemoryRouter>
        );

        fireEvent.click(await screen.findByRole('button', { name: 'Ver detalhes' }));

        expect(await screen.findByText('Aluna Exemplo')).toBeInTheDocument();
        expect(screen.getByText('Coordenadora')).toBeInTheDocument();
        expect(screen.getByText('Contribuiu na discussão')).toBeInTheDocument();
        expect(screen.getByText(/Participação:/)).toBeInTheDocument();
        expect(screen.getByText('Nota final com papel:')).toBeInTheDocument();
        expect(within(screen.getByRole('region', { name: 'Média geral da sessão' })).getByText('8,40')).toBeInTheDocument();
        expect(avaliacaoService.obterAvaliacao).toHaveBeenCalledWith('s1', 'a1');
    });
});
