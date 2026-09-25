import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import {
    MemoryRouter,
    Route,
    Routes,
} from 'react-router-dom';

import {EditarAluno} from './editarAluno';
import { server } from '../mocks/server';
import { erroAtualizacaoAluno } from '../mocks/handlers';

function renderPagina(id = 'aluno-123') {
    return render(
        <MemoryRouter initialEntries={[`/editar/${id}`]}>
            <Routes>
                <Route
                    path="/editar/:id"
                    element={<EditarAluno />}
                />

                <Route
                    path="/"
                    element={<div data-testid="pagina-inicial" />}
                />
            </Routes>
        </MemoryRouter>,
    );
}

describe('EditarAluno (integração)', () => {
    it('atualiza os dados do aluno com sucesso', async () => {
        const user = userEvent.setup();

        renderPagina('aluno-123');

        const nome = screen.getByPlaceholderText('João Silva');
        const matricula = screen.getByPlaceholderText('24111123');
        const email = screen.getByPlaceholderText('discente@uefs.br');

        await user.type(nome, 'Maria Silva Santos');
        await user.type(matricula, '24159805');
        await user.type(email, 'maria@uefs.br');

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(
            await screen.findByText('Dados atualizados com sucesso!'),
        ).toBeInTheDocument();

        expect(
            screen.getByRole('button', { name: /^salvar$/i }),
        ).toBeEnabled();
    });

    it('atualiza os dados mantendo a foto atual quando nenhuma foto nova é escolhida', async () => {
        const user = userEvent.setup();

        renderPagina('aluno-456');

        await user.type(
            screen.getByPlaceholderText('João Silva'),
            'Carlos Souza',
        );

        await user.type(
            screen.getByPlaceholderText('24111123'),
            '24123456',
        );

        await user.type(
            screen.getByPlaceholderText('discente@uefs.br'),
            'carlos@uefs.br',
        );

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(
            await screen.findByText('Dados atualizados com sucesso!'),
        ).toBeInTheDocument();
    });

    it('envia uma nova foto quando o usuário seleciona um arquivo válido', async () => {
        const user = userEvent.setup();

        renderPagina('aluno-789');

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

        await user.type(
            screen.getByPlaceholderText('João Silva'),
            'Ana Oliveira',
        );

        await user.type(
            screen.getByPlaceholderText('24111123'),
            '24111111',
        );

        await user.type(
            screen.getByPlaceholderText('discente@uefs.br'),
            'ana@uefs.br',
        );

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(
            await screen.findByText('Dados atualizados com sucesso!'),
        ).toBeInTheDocument();
    });


    it('rejeita uma foto maior que 1 MB', async () => {
        const user = userEvent.setup();

        renderPagina('aluno-999');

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

        renderPagina('aluno-321');

        await user.type(
            screen.getByPlaceholderText('João Silva'),
            'João Atualizado',
        );

        await user.type(
            screen.getByPlaceholderText('24111123'),
            '24111122',
        );

        await user.type(
            screen.getByPlaceholderText('discente@uefs.br'),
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

    it('não envia a atualização quando a rota não possui id', async () => {
        const user = userEvent.setup();

        render(
            <MemoryRouter initialEntries={['/editar']}>
                <Routes>
                    <Route
                        path="/editar"
                        element={<EditarAluno />}
                    />
                </Routes>
            </MemoryRouter>,
        );

        await user.type(
            screen.getByPlaceholderText('João Silva'),
            'Aluno sem id',
        );

        await user.type(
            screen.getByPlaceholderText('24111123'),
            '24111111',
        );

        await user.type(
            screen.getByPlaceholderText('discente@uefs.br'),
            'semid@uefs.br',
        );

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(
            screen.queryByText('Dados atualizados com sucesso!'),
        ).not.toBeInTheDocument();

        expect(
            screen.queryByText('Erro ao atualizar os dados.'),
        ).not.toBeInTheDocument();
    });
});
