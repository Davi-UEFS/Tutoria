import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TutorCreatePage from '../pages/TutorCreatePage.tsx';
import * as tutorService from '../services/tutorService.ts';

// Mock do hook useNavigate do React Router
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

// Mock da função de cadastrar da API
vi.mock('../services/tutorService', () => ({
    cadastrarTutor: vi.fn(),
}));

describe('TutorCreatePage Integration Test', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('deve cadastrar tutor com sucesso e navegar para /admin/tutores', async () => {
        // Simula que a API respondeu com sucesso
        vi.mocked(tutorService.cadastrarTutor).mockResolvedValueOnce({
            id: '1',
            nome: 'Carlos Souza',
            email: 'carlos@uefs.br',
            matricula: '11223344',
            ativo: true,
        });

        render(
            <MemoryRouter>
                <TutorCreatePage />
            </MemoryRouter>
        );

        // Preenche o formulário
        await userEvent.type(screen.getByPlaceholderText('00000000'), '11223344');
        await userEvent.type(screen.getByPlaceholderText('Antonio Santos'), 'Carlos Souza');
        await userEvent.type(screen.getByPlaceholderText('docente@uefs.br'), 'carlos@uefs.br');

        // Clica em Salvar
        await userEvent.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        // Verifica chamada à API e redirecionamento
        await waitFor(() => {
            expect(tutorService.cadastrarTutor).toHaveBeenCalledWith({
                matricula: '11223344',
                nome: 'Carlos Souza',
                email: 'carlos@uefs.br',
            });
            expect(mockNavigate).toHaveBeenCalledWith('/admin/tutores');
        });
    });

    it('deve exibir mensagem de alerta caso o cadastro retorne erro da API', async () => {
        // Simula que a API lançou um erro de "E-mail já cadastrado"
        vi.mocked(tutorService.cadastrarTutor).mockRejectedValueOnce(
            new Error('E-mail já cadastrado no sistema.')
        );

        render(
            <MemoryRouter>
                <TutorCreatePage />
            </MemoryRouter>
        );

        await userEvent.type(screen.getByPlaceholderText('00000000'), '11223344');
        await userEvent.type(screen.getByPlaceholderText('Antonio Santos'), 'Carlos Souza');
        await userEvent.type(screen.getByPlaceholderText('docente@uefs.br'), 'carlos@uefs.br');

        await userEvent.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        // Garante que a mensagem de erro do backend apareceu na tela
        expect(await screen.findByText('E-mail já cadastrado no sistema.')).toBeInTheDocument();
        expect(mockNavigate).not.toHaveBeenCalled();
    });
});