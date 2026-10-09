import { render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import {
    MemoryRouter,
    Route,
    Routes,
} from 'react-router-dom';

import {EditarAluno} from './editarAluno';
import { server } from '../../../mocks/server';
import { erroAtualizacaoAluno, carregaDadosAluno } from '../../../mocks/handlers';
import {PerfilUsuario} from '../services/alunoService.ts'

function renderPagina() {
    return render(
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
            </Routes>
        </MemoryRouter>,
    );
}

export const alunoExistente:PerfilUsuario = {
    id: "550e8400-e29b-41d4-a716-446655440000",
    nome: "João Silva",
    email: "joaosilva@example.com",
    matricula: "24111999",
    fotoPerfilUrl: null,
    ativo: true,
}

describe('EditarAluno (integração)', () => {
    it('atualiza os dados do aluno com sucesso', async () => {
        const user = userEvent.setup();

        renderPagina();

        const nome = screen.getByPlaceholderText('Ex: Rafael Silva Santos');
        const matricula = screen.getByPlaceholderText('24159805');
        const email = screen.getByPlaceholderText('nome@uefs.br');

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

        renderPagina();

        await user.type(
            screen.getByPlaceholderText('Ex: Rafael Silva Santos'),
            'Carlos Souza',
        );

        await user.type(
            screen.getByPlaceholderText('24159805'),
            '24123456',
        );

        await user.type(
            screen.getByPlaceholderText('nome@uefs.br'),
            'carlos@uefs.br',
        );

        await user.click(
            screen.getByRole('button', { name: /^salvar$/i }),
        );

        expect(
            await screen.findByText('Dados atualizados com sucesso!'),
        ).toBeInTheDocument();
    });

    it('carrega dados do aluno existente', async () => {
        const user = userEvent.setup();
        server.use(
            carregaDadosAluno(alunoExistente),
        )
        renderPagina();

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

        renderPagina();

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
            screen.getByPlaceholderText('Ex: Rafael Silva Santos'),
            'Ana Oliveira',
        );

        await user.type(
            screen.getByPlaceholderText('24159805'),
            '24111111',
        );

        await user.type(
            screen.getByPlaceholderText('nome@uefs.br'),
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

        renderPagina();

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

        renderPagina();

        await user.type(
            screen.getByPlaceholderText('Ex: Rafael Silva Santos'),
            'João Atualizado',
        );

        await user.type(
            screen.getByPlaceholderText('24159805'),
            '24111122',
        );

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
