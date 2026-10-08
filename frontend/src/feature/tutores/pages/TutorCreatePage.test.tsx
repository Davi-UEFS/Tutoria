import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server.ts';
import TutorCreatePage from './TutorCreatePage.tsx';

import { API_BASE_URL } from '../../../shared/services/api.ts';

// Preenche os 3 campos obrigatórios do TutorForm com dados válidos.
async function preencherFormularioValido(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByPlaceholderText('00000000'), '11223344');
    await user.type(screen.getByPlaceholderText('Antonio Santos'), 'Carlos Souza');
    await user.type(screen.getByPlaceholderText('docente@uefs.br'), 'carlos@uefs.br');
}

// Renderiza com rota de destino real, em vez de mockar useNavigate, igual
// em CadastroAlunoPage.test.
function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/admin/tutores/novo']}>
            <Routes>
                <Route path="/admin/tutores/novo" element={<TutorCreatePage />} />
                <Route path="/admin/tutores" element={<div data-testid="pagina-tutores" />} />
            </Routes>
        </MemoryRouter>,
    );
}

describe('TutorCreatePage (integração)', () => {
    beforeEach(() => {
        server.resetHandlers();
    });

    it('cadastra com sucesso e navega para /admin/tutores', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/usuarios/tutores`, async ({ request }) => {
                const body = await request.json();
                expect(body).toEqual({
                    matricula: '11223344',
                    nome: 'Carlos Souza',
                    email: 'carlos@uefs.br',
                });
                return HttpResponse.json(
                    {
                        id: '00000000-0000-0000-0000-000000000001',
                        nome: 'Carlos Souza',
                        email: 'carlos@uefs.br',
                        matricula: '11223344',
                        ativo: true,
                    },
                    { status: 201 },
                );
            }),
        );

        const user = userEvent.setup();
        renderPagina();

        await preencherFormularioValido(user);
        await user.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        expect(await screen.findByTestId('pagina-tutores')).toBeInTheDocument();
    });

    it('não chama a API quando os campos obrigatórios estão vazios', async () => {
        const user = userEvent.setup();
        renderPagina();

        await user.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        expect(await screen.findByText('A matrícula é obrigatória.')).toBeInTheDocument();
        expect(screen.getByText('O nome é obrigatório.')).toBeInTheDocument();
        expect(screen.getByText('O e-mail é obrigatório.')).toBeInTheDocument();
        expect(screen.queryByTestId('pagina-tutores')).not.toBeInTheDocument();
    });

    it('não chama a API quando o e-mail não é institucional (@uefs.br)', async () => {
        const user = userEvent.setup();
        renderPagina();

        await user.type(screen.getByPlaceholderText('00000000'), '11223344');
        await user.type(screen.getByPlaceholderText('Antonio Santos'), 'Carlos Souza');
        await user.type(screen.getByPlaceholderText('docente@uefs.br'), 'carlos@gmail.com');

        await user.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        expect(
            await screen.findByText('O e-mail deve ser institucional (@uefs.br).'),
        ).toBeInTheDocument();
        expect(screen.queryByTestId('pagina-tutores')).not.toBeInTheDocument();
    });

    it('mostra a mensagem de erro do backend quando a matrícula já existe', async () => {
        server.use(
            http.post(`${API_BASE_URL}/api/usuarios/tutores`, () =>
                HttpResponse.json({ erro: 'Matrícula já cadastrada' }, { status: 409 }),
            ),
        );

        const user = userEvent.setup();
        renderPagina();

        await preencherFormularioValido(user);
        await user.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        expect(await screen.findByText('Matrícula já cadastrada')).toBeInTheDocument();
        expect(screen.queryByTestId('pagina-tutores')).not.toBeInTheDocument();
    });

    it('desabilita o botão e mostra "Salvando..." enquanto a requisição está em andamento', async () => {
        let resolverRequisicao: () => void;
        const respostaAdiada = new Promise<void>((resolve) => {
            resolverRequisicao = resolve;
        });

        server.use(
            http.post(`${API_BASE_URL}/api/usuarios/tutores`, async () => {
                await respostaAdiada;
                return HttpResponse.json(
                    { id: '1', nome: 'Carlos Souza', email: 'carlos@uefs.br', matricula: '11223344', ativo: true },
                    { status: 201 },
                );
            }),
        );

        const user = userEvent.setup();
        renderPagina();

        await preencherFormularioValido(user);
        await user.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        expect(await screen.findByRole('button', { name: /salvando/i })).toBeDisabled();

        resolverRequisicao!();
        await screen.findByTestId('pagina-tutores');
    });
});