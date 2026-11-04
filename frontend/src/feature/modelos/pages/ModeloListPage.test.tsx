import {render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse, delay } from 'msw';
import { server } from '../../../mocks/server';
import ModeloListPage from './ModeloListPage';
import type { Modelo } from '../../../shared/services/modeloService';

const API_BASE = 'http://localhost:8080';

function modelo(overrides: Partial<Modelo> = {}): Modelo {
    return {
        id: '00000000-0000-0000-0000-000000000001',
        nome: 'Modelo Padrão Algoritmos I',
        codigoDisciplina: 'EXA854',
        quantidadeCriterios: 3,
        ...overrides,
    };
}

function configurarHandlerModelos() {
    const modelos = [
        modelo({
            id: '1',
            nome: 'Modelo Padrão Algoritmos I',
            codigoDisciplina: 'EXA854',
        }),
        modelo({
            id: '2',
            nome: 'Modelo Estruturas de Dados',
            codigoDisciplina: 'EXA616',
        }),
    ];

    server.use(
        http.get(`${API_BASE}/api/modelos`, ({ request }) => {
            const url = new URL(request.url);
            const termo = url.searchParams.get('termo')?.toLowerCase() ?? '';

            const filtrados = modelos.filter((m) =>
                m.nome.toLowerCase().includes(termo) ||
                m.codigoDisciplina.toLowerCase().includes(termo),
            );

            return HttpResponse.json(paginaCom(filtrados));
        }),
    );
}

function paginaCom(modelos: Modelo[]) {
    return {
        content: modelos,
        totalElements: modelos.length,
        totalPages: 1,
        size: 20,
        number: 0,
    };
}

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/admin/modelos']}>
            <Routes>
                <Route path="/admin/modelos" element={<ModeloListPage />} />
                <Route path="/admin/modelos/novo" element={<div data-testid="pagina-novo-modelo" />} />
                <Route path="/admin/modelos/editar/:id" element={<div data-testid="pagina-editar-modelo" />} />
                <Route path="/admin/tutores" element={<div data-testid="pagina-tutores" />} />
            </Routes>
        </MemoryRouter>,
    );
}

describe('ModeloListPage (integração)', () => {
    beforeEach(() => {
        server.resetHandlers();
    });

    it('mostra o indicador de carregamento e depois a lista de modelos', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos`, async () => {
                await delay(50);
                return HttpResponse.json(paginaCom([modelo()]));
            }),
        );

        renderPagina();

        expect(screen.getByRole('progressbar')).toBeInTheDocument();

        expect(await screen.findByText('Modelo Padrão Algoritmos I')).toBeInTheDocument();
        expect(screen.getByText('EXA854')).toBeInTheDocument();
        expect(screen.getByText('3 critérios cadastrados')).toBeInTheDocument();
    });

    it('usa o singular quando o modelo tem apenas 1 critério', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos`, () =>
                HttpResponse.json(paginaCom([modelo({ quantidadeCriterios: 1 })])),
            ),
        );

        renderPagina();

        expect(await screen.findByText('1 critério cadastrado')).toBeInTheDocument();
    });

    it('mostra mensagem de "nenhum modelo encontrado" quando a lista vem vazia', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos`, () => HttpResponse.json(paginaCom([]))),
        );

        renderPagina();

        expect(await screen.findByText('Nenhum modelo encontrado.')).toBeInTheDocument();
    });

    it('mostra alerta de erro quando a listagem falha', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos`, () =>
                HttpResponse.json({ erro: 'Erro interno do servidor' }, { status: 500 }),
            ),
        );

        renderPagina();

        expect(await screen.findByText('Erro interno do servidor')).toBeInTheDocument();
    });

    it('filtra modelos pelo nome pesquisado', async () => {
        configurarHandlerModelos();

        const user = userEvent.setup({ delay: null });
        renderPagina();

        await screen.findByText('Modelo Padrão Algoritmos I');
        expect(screen.getByText('Modelo Estruturas de Dados')).toBeInTheDocument();

        await user.type(
            screen.getByPlaceholderText('Pesquisar modelo...'),
            'Estruturas',
        );

        await waitFor(() => {
            expect(
                screen.queryByText('Modelo Padrão Algoritmos I'),
            ).not.toBeInTheDocument();

            expect(
                screen.getByText('Modelo Estruturas de Dados'),
            ).toBeInTheDocument();
        }, { timeout: 3000 });
    });

    it('filtra modelos pelo código da disciplina pesquisado', async () => {
        configurarHandlerModelos();

        const user = userEvent.setup({ delay: null });
        renderPagina();

        await screen.findByText('Modelo Padrão Algoritmos I');

        await user.type(
            screen.getByPlaceholderText('Pesquisar modelo...'),
            'EXA616',
        );

        await waitFor(() => {
            expect(
                screen.queryByText('Modelo Padrão Algoritmos I'),
            ).not.toBeInTheDocument();

            expect(
                screen.getByText('Modelo Estruturas de Dados'),
            ).toBeInTheDocument();
        }, { timeout: 3000 });
    });

    it('navega para a tela de cadastro ao clicar em "Cadastrar novo modelo"', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos`, () => HttpResponse.json(paginaCom([]))),
        );

        const user = userEvent.setup({ delay: null });
        renderPagina();

        await screen.findByText('Nenhum modelo encontrado.');

        await user.click(screen.getByRole('button', { name: /cadastrar novo modelo/i }));

        expect(screen.getByTestId('pagina-novo-modelo')).toBeInTheDocument();
    });

    it('navega para a tela de edição ao clicar em "Editar" de um modelo', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos`, () =>
                HttpResponse.json(paginaCom([modelo({ id: '00000000-0000-0000-0000-000000000001' })])),
            ),
        );

        const user = userEvent.setup({ delay: null });
        renderPagina();

        await screen.findByText('Modelo Padrão Algoritmos I');

        await user.click(screen.getByRole('button', { name: /editar/i }));

        expect(screen.getByTestId('pagina-editar-modelo')).toBeInTheDocument();
    });
});