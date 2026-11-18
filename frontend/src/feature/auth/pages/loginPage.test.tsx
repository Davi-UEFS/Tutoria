import { screen, waitFor } from '@testing-library/react';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import LoginPage from './loginPage';

function renderPagina() {
    return renderWithQueryClient(
        <MemoryRouter initialEntries={['/login']}>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route
                    path="/home"
                    element={<div data-testid="pagina-home" />}
                />
                <Route
                    path="/admin/tutores"
                    element={<div data-testid="pagina-admin" />}
                />
                <Route
                    path="/home-tutor"
                    element={<div data-testid="pagina-tutor" />}
                />
                <Route
                    path="/cadastro"
                    element={<div data-testid="pagina-cadastro" />}
                />
            </Routes>
        </MemoryRouter>,
    );
}

describe('LoginPage (integração)', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('faz login com sucesso como ADMIN, salva o token e navega para a listagem de tutores', async () => {
        server.use(
            http.post('http://localhost:8080/api/auth/login', async () => {
                return HttpResponse.json({
                    token: 'token-jwt-teste',
                    nome: 'Davi Medeiros Rocha',
                    tipo: 'ADMIN',
                    fotoPerfilUrl: '/foto.png',
                });
            }),
        );

        const user = userEvent.setup();
        const { queryClient } = renderPagina();
        queryClient.setQueryData(['usuarios', 'detalhes', 'me'], { nome: 'Usuário anterior' });

        await user.type(
            screen.getByPlaceholderText(/nome@exemplo.com/i),
            'davi@uefs.br',
        );
        await user.type(
            screen.getByPlaceholderText(/Digite sua senha/i),
            'senha123',
        );

        await user.click(screen.getByRole('button', { name: /entrar/i }));

        await waitFor(() => {
            expect(screen.getByTestId('pagina-admin')).toBeInTheDocument();
        });

        expect(localStorage.getItem('@token')).toBe('token-jwt-teste');
        expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
        expect(JSON.parse(localStorage.getItem('@user')!)).toEqual({
            token: 'token-jwt-teste',
            nome: 'Davi Medeiros Rocha',
            tipo: 'ADMIN',
            fotoPerfilUrl: '/foto.png',
        });
    });

    it('faz login com sucesso como TUTOR, salva o token e navega para a home de tutor', async () => {
        server.use(
            http.post('http://localhost:8080/api/auth/login', async () => {
                return HttpResponse.json({
                    token: 'token-jwt-teste',
                    nome: 'Davi Medeiros Rocha',
                    tipo: 'TUTOR',
                    fotoPerfilUrl: '/foto.png',
                });
            }),
        );

        const user = userEvent.setup();
        renderPagina();

        await user.type(
            screen.getByPlaceholderText(/nome@exemplo.com/i),
            'davi@uefs.br',
        );
        await user.type(
            screen.getByPlaceholderText(/Digite sua senha/i),
            'senha123',
        );

        await user.click(screen.getByRole('button', { name: /entrar/i }));

        await waitFor(() => {
            expect(screen.getByTestId('pagina-tutor')).toBeInTheDocument();
        });

        expect(localStorage.getItem('@token')).toBe('token-jwt-teste');
        expect(JSON.parse(localStorage.getItem('@user')!)).toEqual({
            token: 'token-jwt-teste',
            nome: 'Davi Medeiros Rocha',
            tipo: 'TUTOR',
            fotoPerfilUrl: '/foto.png',
        });
    });

    it('faz login com sucesso como ALUNO, salva o token e navega para a home', async () => {
        server.use(
            http.post('http://localhost:8080/api/auth/login', async () => {
                return HttpResponse.json({
                    token: 'token-jwt-teste',
                    nome: 'Davi Medeiros Rocha',
                    tipo: 'ALUNO',
                    fotoPerfilUrl: '/foto.png',
                });
            }),
        );

        const user = userEvent.setup();
        renderPagina();

        await user.type(
            screen.getByPlaceholderText(/nome@exemplo.com/i),
            'davi@uefs.br',
        );
        await user.type(
            screen.getByPlaceholderText(/Digite sua senha/i),
            'senha123',
        );

        await user.click(screen.getByRole('button', { name: /entrar/i }));

        await waitFor(() => {
            expect(screen.getByTestId('pagina-home')).toBeInTheDocument();
        });

        expect(localStorage.getItem('@token')).toBe('token-jwt-teste');
        expect(JSON.parse(localStorage.getItem('@user')!)).toEqual({
            token: 'token-jwt-teste',
            nome: 'Davi Medeiros Rocha',
            tipo: 'ALUNO',
            fotoPerfilUrl: '/foto.png',
        });
    });

    it('mostra mensagem de erro quando o backend rejeita as credenciais', async () => {
        server.use(
            http.post('http://localhost:8080/api/auth/login', () => {
                return HttpResponse.json(
                    { erro: 'E-mail ou senha incorretos.' },
                    { status: 401 },
                );
            }),
        );

        const user = userEvent.setup();
        renderPagina();

        await user.type(
            screen.getByPlaceholderText(/nome@exemplo.com/i),
            'davi@uefs.br',
        );
        await user.type(
            screen.getByPlaceholderText(/Digite sua senha/i),
            'senhaErrada',
        );

        await user.click(screen.getByRole('button', { name: /entrar/i }));

        expect(
            await screen.findByText('E-mail ou senha incorretos.'),
        ).toBeInTheDocument();

        expect(screen.queryByTestId('pagina-home')).not.toBeInTheDocument();
        expect(localStorage.getItem('@token')).toBeNull();
    });

    it('não envia o formulário quando o e-mail está vazio', async () => {
        const user = userEvent.setup();
        renderPagina();

        await user.type(
            screen.getByPlaceholderText(/Digite sua senha/i),
            'senha123',
        );

        await user.click(screen.getByRole('button', { name: /entrar/i }));

        expect(
            await screen.findByText('Por favor, preencha todos os campos.'),
        ).toBeInTheDocument();

        expect(screen.queryByTestId('pagina-home')).not.toBeInTheDocument();
    });

    it('não envia o formulário quando a senha está vazia', async () => {
        const user = userEvent.setup();
        renderPagina();

        await user.type(
            screen.getByPlaceholderText(/nome@exemplo.com/i),
            'davi@uefs.br',
        );

        await user.click(screen.getByRole('button', { name: /entrar/i }));

        expect(
            await screen.findByText('Por favor, preencha todos os campos.'),
        ).toBeInTheDocument();

        expect(screen.queryByTestId('pagina-home')).not.toBeInTheDocument();
    });

    it('navega para o cadastro ao clicar em "Cadastre-se"', async () => {
        const user = userEvent.setup();
        renderPagina();

        await user.click(
            screen.getByRole('button', { name: /cadastre-se/i }),
        );

        expect(screen.getByTestId('pagina-cadastro')).toBeInTheDocument();
    });

    it('mostra a mensagem retornada pelo backend quando ela estiver disponível', async () => {
        server.use(
            http.post('http://localhost:8080/api/auth/login', () => {
                return HttpResponse.json(
                    { erro: 'Conta desativada.' },
                    { status: 403 },
                );
            }),
        );

        const user = userEvent.setup();
        renderPagina();

        await user.type(
            screen.getByPlaceholderText(/nome@exemplo.com/i),
            'davi@uefs.br',
        );
        await user.type(
            screen.getByPlaceholderText(/Digite sua senha/i),
            'senha123',
        );

        await user.click(screen.getByRole('button', { name: /entrar/i }));

        expect(
            await screen.findByText('Conta desativada.'),
        ).toBeInTheDocument();
    });
});
