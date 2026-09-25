import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TutorListPage from '../pages/TutorListPage.tsx';
import * as tutorService from '../services/tutorService.ts';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

vi.mock('../services/tutorService', () => ({
    listarTutores: vi.fn(),
    excluirTutor: vi.fn(),
}));

const TUTOR_MOCK = {
    id: '1',
    nome: 'Carlos Souza',
    email: 'carlos@uefs.br',
    matricula: '11223344',
    ativo: true,
};

describe('TutorListPage - Exclusão', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Toda vez que a página carregar, a listagem deve devolver esse tutor
        vi.mocked(tutorService.listarTutores).mockResolvedValue({
            content: [TUTOR_MOCK],
            totalElements: 1,
            totalPages: 1,
            size: 20,
            number: 0,
        });
    });

    it('deve abrir o diálogo de confirmação ao clicar em excluir', async () => {
        render(
            <MemoryRouter>
                <TutorListPage />
            </MemoryRouter>
        );

        // Espera o card do tutor aparecer (a listagem é assíncrona)
        await screen.findByText('Carlos Souza');

        await userEvent.click(screen.getByRole('button', { name: /excluir carlos souza/i }));

        expect(await screen.findByText('Confirmar exclusão')).toBeInTheDocument();
        expect(screen.getByText(/tem certeza que deseja excluir/i)).toBeInTheDocument();
    });

    it('deve excluir o tutor e removê-lo da lista ao confirmar', async () => {
        vi.mocked(tutorService.excluirTutor).mockResolvedValueOnce(undefined);

        render(
            <MemoryRouter>
                <TutorListPage />
            </MemoryRouter>
        );

        await screen.findByText('Carlos Souza');
        await userEvent.click(screen.getByRole('button', { name: /excluir carlos souza/i }));

        // Confirma no diálogo (o botão "Excluir" dentro do DialogActions)
        const botoesExcluir = screen.getAllByRole('button', { name: /^excluir$/i });
        await userEvent.click(botoesExcluir[botoesExcluir.length - 1]);

        await waitFor(() => {
            expect(tutorService.excluirTutor).toHaveBeenCalledWith('1');
        });

        // O card deve sumir da tela depois da exclusão
        await waitFor(() => {
            expect(screen.queryByText('Carlos Souza')).not.toBeInTheDocument();
        });
    });

    it('deve exibir mensagem de erro no diálogo se a exclusão falhar', async () => {
        vi.mocked(tutorService.excluirTutor).mockRejectedValueOnce(
            new Error('Não foi possível excluir o tutor.')
        );

        render(
            <MemoryRouter>
                <TutorListPage />
            </MemoryRouter>
        );

        await screen.findByText('Carlos Souza');
        await userEvent.click(screen.getByRole('button', { name: /excluir carlos souza/i }));

        const botoesExcluir = screen.getAllByRole('button', { name: /^excluir$/i });
        await userEvent.click(botoesExcluir[botoesExcluir.length - 1]);

        expect(await screen.findByText('Não foi possível excluir o tutor.')).toBeInTheDocument();

        // O tutor continua na lista, já que a exclusão falhou
        expect(screen.getAllByText('Carlos Souza')).toHaveLength(2);
    });
});