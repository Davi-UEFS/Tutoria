import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse, delay } from 'msw';
import { server } from '../../../mocks/server';
import ModeloEditPage from './ModeloEditPage';
import type { Modelo } from '../../../shared/services/modeloService';

const API_BASE = 'http://localhost:8080';
const ID = '00000000-0000-0000-0000-000000000001';

function modeloCompleto(overrides: Partial<Modelo> = {}): Modelo {
    return {
        id: ID,
        nome: 'Modelo Padrão Algoritmos I',
        codigoDisciplina: 'EXA854',
        criterios: [
            {
                id: '1',
                nome: 'Assiduidade',
                pesoPadrao: 100,
                descricao: 'Avalia a presença em aula',
                rubrica: {
                    p0: 'Não compareceu',
                    p25: 'Compareceu raramente',
                    p50: 'Compareceu metade das vezes',
                    p75: 'Compareceu na maioria das aulas',
                    p100: 'Compareceu em todas as aulas',
                },
            },
        ],
        ...overrides,
    };
}

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={[`/admin/modelos/editar/${ID}`]}>
            <Routes>
                <Route path="/admin/modelos/editar/:id" element={<ModeloEditPage />} />
                <Route path="/admin/modelos" element={<div data-testid="pagina-modelos" />} />
            </Routes>
        </MemoryRouter>,
    );
}

describe('ModeloEditPage (integração)', () => {
    beforeEach(() => {
        server.resetHandlers();
    });

    it('mostra o indicador de carregamento e depois o formulário preenchido', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos/${ID}`, async () => {
                await delay(50);
                return HttpResponse.json(modeloCompleto());
            }),
        );

        renderPagina();

        expect(screen.getByRole('progressbar')).toBeInTheDocument();

        expect(await screen.findByDisplayValue('Modelo Padrão Algoritmos I')).toBeInTheDocument();
        expect(screen.getByDisplayValue('EXA854')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Assiduidade')).toBeInTheDocument();
    });

    it('mostra alerta de erro quando o carregamento falha, sem exibir o formulário', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos/${ID}`, () =>
                HttpResponse.json({ erro: 'Modelo não encontrado.' }, { status: 404 }),
            ),
        );

        renderPagina();

        expect(await screen.findByText('Modelo não encontrado.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /salvar alterações/i })).not.toBeInTheDocument();
    });

    it('salva as alterações com sucesso e navega para /admin/modelos', async () => {
        let bodyRecebido: any = null;

        server.use(
            http.get(`${API_BASE}/api/modelos/${ID}`, () => HttpResponse.json(modeloCompleto())),
            http.put(`${API_BASE}/api/modelos/${ID}`, async ({ request }) => {
                bodyRecebido = await request.json();
                return HttpResponse.json(modeloCompleto({ nome: 'Modelo Atualizado' }));
            }),
        );

        const user = userEvent.setup({ delay: null });
        renderPagina();

        const nomeInput = await screen.findByDisplayValue('Modelo Padrão Algoritmos I');
        await user.clear(nomeInput);
        await user.type(nomeInput, 'Modelo Atualizado');

        await user.click(screen.getByRole('button', { name: /salvar alterações/i }));

        await waitFor(() => {
            expect(screen.getByTestId('pagina-modelos')).toBeInTheDocument();
        });

        expect(bodyRecebido.nome).toBe('Modelo Atualizado');
        expect(bodyRecebido.criterios).toHaveLength(1);
    });

    it('mostra a mensagem de erro retornada pelo backend e mantém o formulário preenchido', async () => {
        server.use(
            http.get(`${API_BASE}/api/modelos/${ID}`, () => HttpResponse.json(modeloCompleto())),
            http.put(`${API_BASE}/api/modelos/${ID}`, () =>
                HttpResponse.json({ erro: 'Já existe um modelo para essa disciplina.' }, { status: 409 }),
            ),
        );

        const user = userEvent.setup({ delay: null });
        renderPagina();

        await screen.findByDisplayValue('Modelo Padrão Algoritmos I');

        await user.click(screen.getByRole('button', { name: /salvar alterações/i }));

        expect(
            await screen.findByText('Já existe um modelo para essa disciplina.'),
        ).toBeInTheDocument();

        expect(screen.getByDisplayValue('Modelo Padrão Algoritmos I')).toBeInTheDocument();
        expect(screen.queryByTestId('pagina-modelos')).not.toBeInTheDocument();
    });
});