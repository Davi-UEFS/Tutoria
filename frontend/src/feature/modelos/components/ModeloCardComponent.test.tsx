import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { API_BASE_URL } from '../../../shared/services/api';
import type { Modelo } from '../../../shared/services/modeloService';
import { ModeloCardComponent } from './ModeloCardComponent';

const modeloBase: Modelo = {
    id: 'm1',
    nome: 'Modelo Engenharia',
    codigoDisciplina: 'EXA854',
    quantidadeCriterios: 1,
};

function renderCard(modelo: Modelo = modeloBase, onDeleted = vi.fn()) {
    return {
        onDeleted,
        ...render(
            <MemoryRouter initialEntries={['/admin/modelos']}>
                <Routes>
                    <Route
                        path="/admin/modelos"
                        element={<ModeloCardComponent modelo={modelo} onDeleted={onDeleted} />}
                    />
                    <Route path="/admin/modelos/editar/:id" element={<div>Tela de Edição</div>} />
                </Routes>
            </MemoryRouter>,
        ),
    };
}

describe('ModeloCardComponent', () => {
    it('exibe contagem singular/plural de critérios e navega para edição ao clicar em Editar', async () => {
        const user = userEvent.setup();
        renderCard();

        expect(screen.getByText('EXA854')).toBeInTheDocument();
        expect(screen.getByText('Modelo Engenharia')).toBeInTheDocument();
        expect(screen.getByText('1 critério cadastrado')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Editar' }));
        expect(screen.getByText('Tela de Edição')).toBeInTheDocument();
    });

    it('carrega detalhes completos no modal "Visualizar modelo" ao clicar em Ver', async () => {
        server.use(
            http.get(`${API_BASE_URL}/api/modelos/m1`, () =>
                HttpResponse.json({
                    id: 'm1',
                    nome: 'Modelo Engenharia',
                    codigoDisciplina: 'EXA854',
                    criterios: [
                        {
                            id: 'c1',
                            nome: 'Assiduidade',
                            pesoPadrao: 100,
                            descricao: 'Pontualidade nas sessões',
                            rubrica: { p0: 'Falta', p25: 'Atraso', p50: 'Ok', p75: 'Bom', p100: 'Pleno' },
                        },
                    ],
                }),
            ),
        );

        const user = userEvent.setup();
        renderCard({ ...modeloBase, quantidadeCriterios: 2 });

        expect(screen.getByText('2 critérios cadastrados')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Ver' }));

        expect(await screen.findByText('Assiduidade')).toBeInTheDocument();
        expect(screen.getByText('Peso: 100')).toBeInTheDocument();
        expect(screen.getByText('Pleno')).toBeInTheDocument();
    });

    it('exclui o modelo após confirmação e aciona onDeleted, ou exibe erro em caso de falha', async () => {
        server.use(
            http.delete(`${API_BASE_URL}/api/modelos/m1`, () =>
                HttpResponse.json({ erro: 'Modelo em uso por uma turma.' }, { status: 409 }),
            ),
        );

        const user = userEvent.setup();
        const onDeleted = vi.fn();
        renderCard(modeloBase, onDeleted);

        await user.click(screen.getByRole('button', { name: 'Excluir' }));
        const botoesExcluir = screen.getAllByRole('button', { name: 'Excluir' });
        await user.click(botoesExcluir[botoesExcluir.length - 1]);

        expect(await screen.findByRole('alert')).toHaveTextContent('Modelo em uso por uma turma.');
        expect(onDeleted).not.toHaveBeenCalled();

        // Agora sucesso na exclusão
        server.use(
            http.delete(`${API_BASE_URL}/api/modelos/m1`, () => new HttpResponse(null, { status: 204 })),
        );

        const botoesConfirmar = screen.getAllByRole('button', { name: 'Excluir' });
        await user.click(botoesConfirmar[botoesConfirmar.length - 1]);

        await waitFor(() => expect(onDeleted).toHaveBeenCalledWith('m1'));
    });
});
