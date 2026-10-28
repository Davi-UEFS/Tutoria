import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProblemasPage from './problemasPage';

// Importações dos serviços a serem mockados
import * as problemasService from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';
import * as sessaoService from '../../../shared/services/sessaoService';

// Mock dos serviços para isolar os testes
vi.mock('../../../shared/services/problemasService', () => ({
    buscarProblemasPorTurma: vi.fn(),
    criarProblema: vi.fn(),
    excluirProblema: vi.fn(),
    atualizarProblema: vi.fn(),
}));

vi.mock('../../../shared/services/turmaService', () => ({
    turmaService: {
        buscarPorId: vi.fn(),
    }
}));

vi.mock('../../../shared/services/sessaoService', () => ({
    listarSessoesPorProblema: vi.fn(),
}));

const renderPagina = () => {
    return render(
        <MemoryRouter initialEntries={['/turmas/123e4567-e89b-12d3-a456-426614174000/problemas']}>
            <Routes>
                <Route path="/turmas/:turmaId/problemas" element={<ProblemasPage />} />
            </Routes>
        </MemoryRouter>
    );
};

describe('ProblemasPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        // Mocks base para não quebrar o Promise.all() do useEffect
        vi.mocked(turmaService.buscarPorId).mockResolvedValue({
            id: '123e4567-e89b-12d3-a456-426614174000',
            nome: 'Turma de Teste',
        } as any);

        // Por padrão, retorna 0 sessões
        vi.mocked(sessaoService.listarSessoesPorProblema).mockResolvedValue({
            content: [],
            pageable: { pageNumber: 0, pageSize: 20 },
            totalElements: 0,
            totalPages: 0,
            number: 0,
            size: 20,
            first: true,
            last: true,
            empty: true,
        });
    });

    it('renderiza a lista de problemas e o nome da turma', async () => {
        vi.mocked(problemasService.buscarProblemasPorTurma).mockResolvedValue([
            { id: '1', titulo: 'Problema 1', dataInicio: '2023-10-01', dataFim: '2023-10-10' }
        ]);

        renderPagina();

        expect(screen.getByRole('progressbar')).toBeInTheDocument(); // Loading state

        await waitFor(() => {
            expect(screen.getByText('Problema 1')).toBeInTheDocument();
            expect(screen.getByText('Turma de Teste')).toBeInTheDocument(); // Confirma se carregou o Header com nome da turma
        });
    });

    it('abre o modal de criação e adiciona um problema', async () => {
        vi.mocked(problemasService.buscarProblemasPorTurma).mockResolvedValue([]);
        vi.mocked(problemasService.criarProblema).mockResolvedValue({
            id: '2', titulo: 'Novo Problema', dataInicio: '2023-11-01', dataFim: '2023-11-05'
        });

        const user = userEvent.setup();
        renderPagina();

        await waitFor(() => {
            expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
        });

        await user.click(screen.getByText(/criar novo problema/i));

        // Pega o Dialog de criação especificamente (o que está visível)
        const dialog = await screen.findByRole('dialog', { name: /criar novo problema/i });
        //const inputs = within(dialog).getAllByRole('textbox'); // Caso CustomInput renderize como textbox
        // Se CustomInput usar type="date", eles não são 'textbox'. 
        // Alternativa segura buscando os inputs visíveis no dialog:
        const dialogInputs = dialog.querySelectorAll('input');
        
        await user.type(dialogInputs[0], 'Novo Problema');
        await user.type(dialogInputs[1], '2023-11-01');
        await user.type(dialogInputs[2], '2023-11-05');

        await user.click(within(dialog).getByRole('button', { name: /^salvar$/i }));

        await waitFor(() => {
            expect(screen.getByText('Novo Problema')).toBeInTheDocument();
        });
        expect(problemasService.criarProblema).toHaveBeenCalled();
    });
});