import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import ModeloCreatePage from './ModeloCreatePage';

const API_BASE = 'http://localhost:8080';

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/admin/modelos/novo']}>
            <Routes>
                <Route path="/admin/modelos/novo" element={<ModeloCreatePage />} />
                <Route
                    path="/admin/modelos"
                    element={<div data-testid="pagina-modelos-cadastrados" />}
                />
            </Routes>
        </MemoryRouter>,
    );
}

// Preenche nome, peso e descrição do critério no índice `index`, e salva uma
// rubrica completa para ele (os 5 campos, com texto qualquer, só pra passar
// na validação de "rubrica preenchida").
async function preencherCriterio(
    user: ReturnType<typeof userEvent.setup>,
    index: number,
    { nome, peso, descricao }: { nome: string; peso: number; descricao: string },
) {
    const nomesInputs = screen.getAllByPlaceholderText('Ex: Assiduidade');
    await user.type(nomesInputs[index], nome);

    const pesoInput = screen.getByTestId(`peso-input-${index}`);
    await user.clear(pesoInput);
    await user.type(pesoInput, String(peso));

    const descricoesInputs = screen.getAllByPlaceholderText(
        'Detalhe o objetivo avaliativo deste segmento...',
    );
    await user.type(descricoesInputs[index], descricao);

    const botoesRubrica = screen.getAllByRole('button', {
        name: /^(Adicionar|Editar) rubricas$/i,
    });

    await user.click(botoesRubrica[index]);
    const dialog = await screen.findByRole('dialog');
    const camposRubrica = within(dialog).getAllByPlaceholderText(
        'Descrição do nível esperado...',
    );
    for (const campo of camposRubrica) {
        await user.type(campo, 'Nível adequado');
    }

    await user.click(within(dialog).getByRole('button', { name: /^salvar$/i }));
}

describe('ModeloCreatePage (integração)', () => {

    it('mostra erro de validação quando nome e código estão vazios', async () => {
        const user = userEvent.setup();
        renderPagina();

        await user.click(screen.getByRole('button', { name: /cadastrar e continuar/i }));

        expect(
            await screen.findByText('O nome do modelo é obrigatório.'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('O código da disciplina é obrigatório.'),
        ).toBeInTheDocument();

        expect(screen.queryByTestId('pagina-modelos-cadastrados')).not.toBeInTheDocument();
    });

    it('mostra erro quando a soma dos pesos não fecha em 100%', async () => {
        const user = userEvent.setup({ delay: null });
        renderPagina();

        await user.type(screen.getByPlaceholderText('Ex: Modelo Padrão Algoritmos I'), 'Modelo Teste');
        await user.type(screen.getByPlaceholderText('Ex: EXA854'), 'EXA616');

        // Critério único, padrão vem com peso 50 — não mexo nele, então soma fica em 50%.
        await user.type(screen.getByPlaceholderText('Ex: Assiduidade'), 'Participação');
        await user.type(
            screen.getByPlaceholderText('Detalhe o objetivo avaliativo deste segmento...'),
            'Avalia a presença em aula',
        );

        await user.click(screen.getByRole('button', { name: /^Adicionar rubricas$/i }));
        const dialog = await screen.findByRole('dialog');
        for (const campo of within(dialog).getAllByPlaceholderText('Descrição do nível esperado...')) {
            await user.type(campo, 'Nível adequado');
        }
        await user.click(within(dialog).getByRole('button', { name: /^salvar$/i }));

        await user.click(screen.getByRole('button', { name: /cadastrar e continuar/i }));

        expect(
            await screen.findByText('A soma dos pesos dos critérios deve ser exatamente 100% (atual: 50%).'),
        ).toBeInTheDocument();

        expect(screen.queryByTestId('pagina-modelos-cadastrados')).not.toBeInTheDocument();
    }, 10000);

    it('mostra a mensagem de erro retornada pelo backend quando o cadastro falha', async () => {
        server.use(
            http.post(`${API_BASE}/api/modelos`, () =>
                HttpResponse.json({ erro: 'Já existe um modelo para essa disciplina.' }, { status: 409 }),
            ),
        );

        const user = userEvent.setup({delay: null});
        renderPagina();

        await user.type(screen.getByPlaceholderText('Ex: Modelo Padrão Algoritmos I'), 'Modelo Teste');
        await user.type(screen.getByPlaceholderText('Ex: EXA854'), 'EXA616');

        const pesoInput = screen.getByTestId('peso-input-0');
        await user.clear(pesoInput);
        await user.type(pesoInput, '100');

        await preencherCriterio(user, 0, {
            nome: 'Participação',
            peso: 100,
            descricao: 'Avalia a presença em aula',
        });

        await user.click(screen.getByRole('button', { name: /cadastrar e continuar/i }));

        expect(
            await screen.findByText('Já existe um modelo para essa disciplina.'),
        ).toBeInTheDocument();

        expect(screen.queryByTestId('pagina-modelos-cadastrados')).not.toBeInTheDocument();
    }, 10000);

    it('cadastra modelo corretamente com dois critérios e navega para /admin/modelos', async () => {
        let bodyDaRequisicaoEnviada: any = null;

        server.use(
            http.post(`${API_BASE}/api/modelos`, async ({ request }) => {
                bodyDaRequisicaoEnviada = await request.json();
                return HttpResponse.json(
                    { id: '1', nome: 'Modelo Teste', codigoDisciplina: 'EXA616', quantidadeCriterios: 2 },
                    { status: 201 },
                );
            }),
        );

        const user = userEvent.setup({delay: null});
        renderPagina();

        await user.type(screen.getByPlaceholderText('Ex: Modelo Padrão Algoritmos I'), 'Modelo Teste');
        await user.type(screen.getByPlaceholderText('Ex: EXA854'), 'EXA616');

        await preencherCriterio(user, 0, {
            nome: 'Assiduidade',
            peso: 50,
            descricao: 'Avalia a presença em aula',
        });

        // Adiciona o segundo critério.
        await user.click(screen.getByRole('button', { name: 'Adicionar Critério' }));

        await preencherCriterio(user, 1, {
            nome: 'Qualidade técnica',
            peso: 50,
            descricao: 'Avalia a qualidade da entrega',
        });

        await user.click(screen.getByRole('button', { name: /cadastrar e continuar/i }));

        expect(
            await screen.findByTestId('pagina-modelos-cadastrados')
        ).toBeInTheDocument();

        expect(bodyDaRequisicaoEnviada.nome).toBe('Modelo Teste');
        expect(bodyDaRequisicaoEnviada.codigoDisciplina).toBe('EXA616');
        expect(bodyDaRequisicaoEnviada.criterios).toHaveLength(2);
        expect(bodyDaRequisicaoEnviada.criterios[0].nome).toBe('Assiduidade');
        expect(bodyDaRequisicaoEnviada.criterios[0].pesoPadrao).toBe(50);
        expect(bodyDaRequisicaoEnviada.criterios[1].nome).toBe('Qualidade técnica');
        expect(bodyDaRequisicaoEnviada.criterios[1].pesoPadrao).toBe(50);
    }, 25000);


});
