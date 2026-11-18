import { screen, waitFor } from '@testing-library/react';
import { renderWithQueryClient } from '../../../test/renderWithQueryClient';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import {
    MemoryRouter,
    Route,
    Routes,
} from 'react-router-dom';

import {EditarAluno} from './editarAluno';
import { server } from '../../../mocks/server';
import { erroAtualizacaoAluno, carregaDadosAluno } from '../../../mocks/handlers';
import type {PerfilUsuario} from '../../../shared/services/alunoService.ts'
import { API_BASE_URL } from '../../../shared/services/api';

async function renderPagina() {
    const resultado = renderWithQueryClient(
        <MemoryRouter initialEntries={[`/editar`]}>
            <Routes>
                <Route
                    path="/editar"
                    element={<EditarAluno />}
                />

                <Route
                    path="/"
                    element={<div data-testid="pagina-inicial" />}
                />
                <Route
                    path="/perfil"
                    element={<div data-testid="pagina-perfil" />}
                />
            </Routes>
        </MemoryRouter>,
    );
    await screen.findByPlaceholderText('Ex: Rafael Silva Santos');
    return resultado;
}

export const alunoExistente:PerfilUsuario = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    nome: "João Silva",
    email: "joaosilva@example.com",
    matricula: "24111999",
    fotoPerfilUrl: 'https://r2.exemplo.com/foto-atual.png',
    ativo: true,
}

describe('EditarAluno (integração)', () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem('@user', JSON.stringify({ ...alunoExistente, tipo: 'ALUNO' }));
        server.use(
            carregaDadosAluno(alunoExistente),
            http.put(`${API_BASE_URL}/api/usuarios/me`, async ({ request }) => {
                const dados = await request.formData();
                return HttpResponse.json({
                    ...alunoExistente,
                    nome: dados.get('nome'),
                    matricula: dados.get('matricula'),
                    email: dados.get('email'),
                    fotoPerfilUrl: dados.has('foto')
                        ? 'https://r2.exemplo.com/nova-foto.png'
                        : alunoExistente.fotoPerfilUrl,
                });
            }),
        );
    });

    afterEach(() => {
        localStorage.clear();
    });

    it('atualiza os dados do aluno com sucesso', async () => {
        const user = userEvent.setup();

        const { queryClient } = await renderPagina();

        const nome = screen.getByPlaceholderText('Ex: Rafael Silva Santos');
        const matricula = screen.getByPlaceholderText('24159805');
        const email = screen.getByPlaceholderText('nome@uefs.br');

        await user.clear(nome);
        await user.type(nome, 'Maria Silva Santos');
        await user.clear(matricula);
        await user.type(matricula, '24159805');
        await user.clear(email);
        await user.type(email, 'maria@uefs.br');

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(await screen.findByTestId('pagina-perfil')).toBeInTheDocument();
        expect(queryClient.getQueryData(['usuarios', 'detalhes', 'me'])).toEqual({
            ...alunoExistente,
            nome: 'Maria Silva Santos',
            matricula: '24159805',
            email: 'maria@uefs.br',
        });
    });

    it('atualiza os dados mantendo a foto atual quando nenhuma foto nova é escolhida', async () => {
        const user = userEvent.setup();

        const { queryClient } = await renderPagina();

        expect(screen.getByRole('img')).toHaveAttribute('src', alunoExistente.fotoPerfilUrl);
        await user.clear(screen.getByPlaceholderText('Ex: Rafael Silva Santos'));
        await user.type(
            screen.getByPlaceholderText('Ex: Rafael Silva Santos'),
            'Carlos Souza',
        );

        await user.clear(screen.getByPlaceholderText('24159805'));
        await user.type(
            screen.getByPlaceholderText('24159805'),
            '24123456',
        );

        await user.clear(screen.getByPlaceholderText('nome@uefs.br'));
        await user.type(
            screen.getByPlaceholderText('nome@uefs.br'),
            'carlos@uefs.br',
        );

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(await screen.findByTestId('pagina-perfil')).toBeInTheDocument();
        expect(queryClient.getQueryData<PerfilUsuario>(['usuarios', 'detalhes', 'me'])?.fotoPerfilUrl)
            .toBe(alunoExistente.fotoPerfilUrl);
    });

    it('carrega dados do aluno existente', async () => {

        await renderPagina();

        await waitFor(() => {
            expect(
                screen.getByPlaceholderText('Ex: Rafael Silva Santos'),
            ).toHaveValue('João Silva');

            expect(
                screen.getByPlaceholderText('24159805'),
            ).toHaveValue('24111999');

            expect(
                screen.getByPlaceholderText('nome@uefs.br'),
            ).toHaveValue('joaosilva@example.com');
        });

    })

    it('envia uma nova foto quando o usuário seleciona um arquivo válido', async () => {
        const user = userEvent.setup();

        const { queryClient } = await renderPagina();

        const input = document.querySelector(
            '#upload-foto',
        ) as HTMLInputElement;

        const foto = new File(
            ['conteudo-da-foto'],
            'nova-foto.png',
            { type: 'image/png' },
        );

        await user.upload(input, foto);

        expect(input.files?.[0]?.name).toBe('nova-foto.png');

        const imagens = await screen.findAllByRole('img');

        expect(
            imagens.some(
                (imagem) => imagem.getAttribute('src') === 'blob:mock-url',
            ),
        ).toBe(true);

        await user.clear(screen.getByPlaceholderText('Ex: Rafael Silva Santos'));
        await user.type(
            screen.getByPlaceholderText('Ex: Rafael Silva Santos'),
            'Ana Oliveira',
        );

        await user.clear(screen.getByPlaceholderText('24159805'));
        await user.type(
            screen.getByPlaceholderText('24159805'),
            '24111111',
        );

        await user.clear(screen.getByPlaceholderText('nome@uefs.br'));
        await user.type(
            screen.getByPlaceholderText('nome@uefs.br'),
            'ana@uefs.br',
        );

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(await screen.findByTestId('pagina-perfil')).toBeInTheDocument();
        expect(queryClient.getQueryData<PerfilUsuario>(['usuarios', 'detalhes', 'me'])?.fotoPerfilUrl)
            .toBe('https://r2.exemplo.com/nova-foto.png');
    });


    it('rejeita uma foto maior que 1 MB', async () => {
        const user = userEvent.setup();

        await renderPagina();

        const arquivoGrande = new File(
            [new Uint8Array(2 * 1024 * 1024)],
            'foto-grande.png',
            { type: 'image/png' },
        );

        const input = screen.getByLabelText('Carregar nova foto');

        await user.upload(input, arquivoGrande);

        expect(
            await screen.findByText('A foto deve ter no máximo 1MB.'),
        ).toBeInTheDocument();

        expect(
            screen.queryByText('foto-grande.png'),
        ).not.toBeInTheDocument();
    });

    it('mostra a mensagem retornada pelo backend quando a atualização falha', async () => {
        server.use(
            erroAtualizacaoAluno(
                'E-mail já utilizado por outro aluno',
                409,
            ),
        );

        const user = userEvent.setup();

        await renderPagina();

        await user.clear(screen.getByPlaceholderText('Ex: Rafael Silva Santos'));
        await user.type(
            screen.getByPlaceholderText('Ex: Rafael Silva Santos'),
            'João Atualizado',
        );

        await user.clear(screen.getByPlaceholderText('24159805'));
        await user.type(
            screen.getByPlaceholderText('24159805'),
            '24111122',
        );

        await user.clear(screen.getByPlaceholderText('nome@uefs.br'));
        await user.type(
            screen.getByPlaceholderText('nome@uefs.br'),
            'joao@uefs.br',
        );

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(
            await screen.findByText(
                'E-mail já utilizado por outro aluno',
            ),
        ).toBeInTheDocument();
    });

});
