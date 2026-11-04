    import { render, screen, waitFor, waitForElementToBeRemoved, within } from '@testing-library/react';
    import userEvent from '@testing-library/user-event';
    import { describe, it, expect, beforeEach } from 'vitest';
    import { MemoryRouter } from 'react-router-dom';
    import { http, HttpResponse, delay } from 'msw';
    import { server } from '../../../mocks/server.ts';
    import TutorListPage from './TutorListPage.tsx';
    import type { Tutor } from '../../../shared/services/tutorService.ts';

    import { API_BASE_URL } from '../../../shared/services/api.ts';


    function tutor(overrides: Partial<Tutor> = {}): Tutor {
        return {
            id: '00000000-0000-0000-0000-000000000001',
            nome: 'Carlos Souza',
            email: 'carlos@uefs.br',
            matricula: '11223344',
            ativo: true,
            ...overrides,
        };
    }

    function paginaCom(tutores: Tutor[]) {
        return {
            content: tutores,
            totalElements: tutores.length,
            totalPages: 1,
            size: 20,
            number: 0,
        };
    }

    function renderPagina() {
        return render(
            <MemoryRouter>
                <TutorListPage />
            </MemoryRouter>,
        );
    }

    describe('TutorListPage (integração)', () => {
        beforeEach(() => {
            server.resetHandlers();
        });

        it('mostra o indicador de carregamento e depois a lista de tutores', async () => {
            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, async () => {
                    await delay(50);
                    return HttpResponse.json(paginaCom([tutor()]));
                }),
            );

            renderPagina();

            expect(screen.getByRole('progressbar')).toBeInTheDocument();

            expect(await screen.findByText('Carlos Souza')).toBeInTheDocument();
            expect(screen.getByText('carlos@uefs.br')).toBeInTheDocument();
        });

        it('aplica o filtro ao digitar no campo de pesquisa (com debounce)', async () => {
            const maria = tutor({
                id: '00000000-0000-0000-0000-000000000002',
                nome: 'Maria Silva',
                email: 'maria@uefs.br',
                matricula: '55667788',
            });
            const carlos = tutor();
            const termosRecebidos: string[] = [];

            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, ({ request }) => {
                    // Ajuste o nome do parâmetro se o seu listarTutores usar outro (ex.: 'busca', 'q')
                    const termo = new URL(request.url).searchParams.get('nome') ?? '';
                    termosRecebidos.push(termo);

                    const filtrados = [carlos, maria].filter((t) =>
                        t.nome.toLowerCase().includes(termo.toLowerCase()),
                    );
                    return HttpResponse.json(paginaCom(filtrados));
                }),
            );

            const user = userEvent.setup();
            renderPagina();

            // Carga inicial: sem filtro, os dois aparecem
            expect(await screen.findByText('Carlos Souza')).toBeInTheDocument();
            expect(screen.getByText('Maria Silva')).toBeInTheDocument();

            await user.type(screen.getByPlaceholderText('Pesquisar tutor...'), 'Maria');

            // Após o debounce (500ms), a lista é refeita com o termo digitado
            await waitFor(
                () => expect(screen.queryByText('Carlos Souza')).not.toBeInTheDocument(),
                { timeout: 3000 },
            );
            expect(screen.getByText('Maria Silva')).toBeInTheDocument();

            // O servidor recebeu o termo completo, e o debounce evitou uma requisição por tecla
            expect(termosRecebidos).toContain('Maria');
            expect(termosRecebidos).not.toContain('M');
            expect(termosRecebidos).not.toContain('Ma');
        });

        it('mostra "nenhum tutor encontrado" quando o filtro não retorna resultados', async () => {
            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, ({ request }) => {
                    const termo = new URL(request.url).searchParams.get('nome') ?? '';
                    return HttpResponse.json(paginaCom(termo ? [] : [tutor()]));
                }),
            );

            const user = userEvent.setup();
            renderPagina();

            await screen.findByText('Carlos Souza');
            await user.type(screen.getByPlaceholderText('Pesquisar tutor...'), 'inexistente');

            expect(
                await screen.findByText('Nenhum tutor encontrado.', {}, { timeout: 3000 }),
            ).toBeInTheDocument();
        });

        it('mostra mensagem de "nenhum tutor encontrado" quando a lista vem vazia', async () => {
            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, () => HttpResponse.json(paginaCom([]))),
            );

            renderPagina();

            expect(await screen.findByText('Nenhum tutor encontrado.')).toBeInTheDocument();
        });

        it('mostra alerta de erro quando a listagem falha', async () => {
            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, () =>
                    HttpResponse.json({ erro: 'Erro interno do servidor' }, { status: 500 }),
                ),
            );

            renderPagina();

            expect(await screen.findByText('Erro interno do servidor')).toBeInTheDocument();
        });

        it('exclui um tutor com sucesso após confirmar no diálogo', async () => {
            const alvo = tutor();
            let tutores = [alvo];

            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, () =>
                    HttpResponse.json(paginaCom(tutores)),
                ),

                http.delete(`${API_BASE_URL}/api/usuarios/${alvo.id}`, () => {
                    tutores = tutores.filter((t) => t.id !== alvo.id);

                    return new HttpResponse(null, { status: 204 });
                }),
            );

            const user = userEvent.setup();
            renderPagina();

            await screen.findByText('Carlos Souza');

            await user.click(
                screen.getByRole('button', { name: `Excluir ${alvo.nome}` }),
            );

            const dialog = await screen.findByRole('dialog');

            expect(
                within(dialog).getByText(/tem certeza que deseja excluir/i),
            ).toBeInTheDocument();

            await user.click(
                within(dialog).getByRole('button', { name: /^excluir$/i }),
            );

            await waitFor(() => {
                expect(screen.queryByText('Carlos Souza'))
                    .not.toBeInTheDocument();
            });
        });

        it('não exclui o tutor quando o usuário cancela o diálogo', async () => {
            const alvo = tutor();
            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, () => HttpResponse.json(paginaCom([alvo]))),
            );

            const user = userEvent.setup();
            renderPagina();

            await screen.findByText('Carlos Souza');
            await user.click(screen.getByRole('button', { name: `Excluir ${alvo.nome}` }));

            const dialog = await screen.findByRole('dialog');
            await user.click(within(dialog).getByRole('button', { name: /cancelar/i }));

            await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
            expect(screen.getByText('Carlos Souza')).toBeInTheDocument();
        });

        it('mostra erro dentro do diálogo quando a exclusão falha, sem remover o card', async () => {
            const alvo = tutor();
            server.use(
                http.get(`${API_BASE_URL}/api/usuarios/tutores`, () => HttpResponse.json(paginaCom([alvo]))),
                http.delete(`${API_BASE_URL}/api/usuarios/${alvo.id}`, () =>
                    HttpResponse.json({ erro: 'Não é possível excluir um tutor com turmas ativas' }, { status: 409 }),
                ),
            );

            const user = userEvent.setup();
            renderPagina();

            await screen.findByText('Carlos Souza');
            await user.click(screen.getByRole('button', { name: `Excluir ${alvo.nome}` }));

            const dialog = await screen.findByRole('dialog');
            await user.click(within(dialog).getByRole('button', { name: /^excluir$/i }));

            expect(
                await within(dialog).findByText('Não é possível excluir um tutor com turmas ativas'),
            ).toBeInTheDocument();
            // Usa o e-mail (não duplicado no diálogo) para confirmar que o card continua na lista
            expect(screen.getByText('carlos@uefs.br')).toBeInTheDocument();
        });
    });