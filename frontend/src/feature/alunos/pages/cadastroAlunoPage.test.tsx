import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, it, expect } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { erroBackend } from '../../../mocks/handlers';
import CadastroAlunoPage from './cadastroAlunoPage';
import { File as NodeFile } from 'node:buffer';

// Helper: preenche todos os campos obrigatórios com dados válidos.
// Os seletores por placeholder seguem o mesmo padrão que o time já usa no teste do CustomInput.
// Se o placeholder real for diferente do que está em CadastroAlunoPage.tsx, ajuste aqui.
async function preencherFormularioValido(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByPlaceholderText('Ex: Rafael Silva Santos'), 'Rafael Silva Santos');
    await user.type(screen.getByPlaceholderText('24159805'), '24159805');
    await user.type(screen.getByPlaceholderText('nome@uefs.br'), 'rafael@uefs.br');
    await user.type(screen.getByPlaceholderText('Mínimo 6 caracteres'), 'senha123');
    await user.type(screen.getByPlaceholderText('Repetir senha'), 'senha123');

    const foto = new File(['conteudo-fake'], 'foto.png', { type: 'image/png' });    // AppPhotoUpload não expõe um label acessível para o input de arquivo,
    // então pegamos direto pelo seletor CSS.
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(fileInput, foto);
    await user.click(screen.getByRole('checkbox', { name: /li e aceito os/i }));
}

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/cadastro']}>
            <Routes>
                <Route path="/cadastro" element={<CadastroAlunoPage />} />
                <Route
                    path="/login"
                    element={<div data-testid="pagina-login" />}
                />
            </Routes>
        </MemoryRouter>,
    );
}


describe('CadastroAlunoPage (integração)', () => {
    afterEach(() => {
        sessionStorage.removeItem('confirmacaoAlunoEmail');
    });

    // Temporário. Só para testar o ambiente de testes.
    it('usa File nativo no ambiente de testes', () => {
        const arquivo = new File(['teste'], 'teste.png', {
            type: 'image/png',
        });

        expect(arquivo).toBeInstanceOf(NodeFile);
        expect(arquivo.constructor).toBe(NodeFile);
    });

    it('permite ver e ocultar a senha e a confirmação durante o cadastro', async () => {
        const user = userEvent.setup({ delay: null });
        renderPagina();

        expect(screen.getByPlaceholderText('Mínimo 6 caracteres')).toHaveAttribute('type', 'password');
        expect(screen.getByPlaceholderText('Repetir senha')).toHaveAttribute('type', 'password');

        const botoesMostrarSenha = screen.getAllByRole('button', { name: 'Mostrar senha' });
        await user.click(botoesMostrarSenha[0]);
        expect(screen.getByPlaceholderText('Mínimo 6 caracteres')).toHaveAttribute('type', 'text');

        await user.click(botoesMostrarSenha[1]);
        expect(screen.getByPlaceholderText('Repetir senha')).toHaveAttribute('type', 'text');
    });


    it('cadastra, confirma o e-mail e navega para a tela de login', async () => {
        const user = userEvent.setup({ delay: null });
        renderPagina();

        await preencherFormularioValido(user);
        await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

        expect(
            await screen.findByText(/digite o código de 6 dígitos enviado para rafael@uefs.br/i),
        ).toBeInTheDocument();

        await user.type(screen.getByPlaceholderText('123456'), '123456');
        await user.click(screen.getByRole('button', { name: /confirmar e-mail/i }));

        expect(
            await screen.findByText(/e-mail confirmado com sucesso/i),
        ).toBeInTheDocument();

        // Clica no botão OK do popup para ser direcionado ao login
        await user.click(screen.getByRole('button', { name: /^ok$/i }));

        expect(
            await screen.findByTestId('pagina-login'),
        ).toBeInTheDocument();

    }, 10000);

    it('exige um código de confirmação com seis números', async () => {
        const user = userEvent.setup({ delay: null });
        renderPagina();

        await preencherFormularioValido(user);
        await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));
        await screen.findByText(/digite o código de 6 dígitos enviado/i);
        await user.type(screen.getByPlaceholderText('123456'), '123');
        await user.click(screen.getByRole('button', { name: /confirmar e-mail/i }));

        expect(await screen.findByText('O código deve conter 6 números.')).toBeInTheDocument();
    }, 10000);

    it('não envia o formulário quando as senhas não coincidem', async () => {
        const user = userEvent.setup({ delay: null });
        renderPagina();

        await preencherFormularioValido(user);
        // Sobrescreve a confirmação para divergir da senha
        const confirmar = screen.getByPlaceholderText('Repetir senha');
        await user.clear(confirmar);
        await user.type(confirmar, 'outraSenha');

        await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

        expect(await screen.findByText('As senhas não coincidem!')).toBeInTheDocument();
        // Verifica se não foi para a pagina de login
        expect(
            screen.queryByTestId('pagina-login'),
        ).not.toBeInTheDocument();

    }, 10000);

    it('não envia o formulário quando a foto não foi selecionada', async () => {
        const user = userEvent.setup({ delay: null });
        renderPagina();

        // Preenche tudo, exceto a foto
        await user.type(screen.getByPlaceholderText('Ex: Rafael Silva Santos'), 'Rafael Silva Santos');
        await user.type(screen.getByPlaceholderText('24159805'), '24159805');
        await user.type(screen.getByPlaceholderText('nome@uefs.br'), 'rafael@uefs.br');
        await user.type(screen.getByPlaceholderText('Mínimo 6 caracteres'), 'senha123');
        await user.type(screen.getByPlaceholderText('Repetir senha'), 'senha123');

        await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

        expect(
            await screen.findByText(
                'A fotografia de perfil é obrigatória para o carômetro.',
            ),
        ).toBeInTheDocument();
        // Verifica se não foi para a pagina de login
        expect(
            screen.queryByTestId('pagina-login'),
        ).not.toBeInTheDocument();

    }, 10000);

    it('mostra a mensagem de erro do backend quando o cadastro falha (ex.: e-mail duplicado)', async () => {
        // Formato real confirmado no GlobalExceptionHandler: { "erro": "..." }, status 409.
        server.use(erroBackend('E-mail já cadastrado', 409));

        const user = userEvent.setup({ delay: null });
        renderPagina();

        await preencherFormularioValido(user);
        await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

        expect(
            await screen.findByText(/e-mail já cadastrado/i),
        ).toBeInTheDocument();
        // Verifica se não foi para a pagina login
        expect(
            screen.queryByTestId('pagina-login'),
        ).not.toBeInTheDocument();

    }, 10000);



    it('não deixa selecionar foto maior que o limite do backend (1MB)', async () => {
        renderPagina();

        const arquivoDe2MB = new File([new Uint8Array(2 * 1024 * 1024)], 'grande.png', {
            type: 'image/png',
        });
        const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
        await userEvent.upload(fileInput, arquivoDe2MB);

        // Verifica que a mensagem de erro de 1MB aparece na tela
        expect(screen.getByText(/arquivo muito grande/i)).toBeInTheDocument();
    });

    it('mostra o texto genérico de fallback em erro de validação (@Valid), não o motivo real', async () => {
        // O GlobalExceptionHandler devolve erro de validação como um MAPA POR CAMPO,
        // ex.: { "email": "O email deve ser válido" }.
        // Como CadastroAlunoPage.tsx só olha errorData.message no handleSubmit, o usuário nunca vê o motivo
        // real de por que o cadastro falhou.
        server.use(
            http.post('http://localhost:8080/api/usuarios/alunos', () =>
                HttpResponse.json({ email: 'O email deve ser válido' }, { status: 400 }),
            ),
        );

        const user = userEvent.setup({ delay: null });
        renderPagina();

        await preencherFormularioValido(user);
        await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

        expect(
            await screen.findByText(
                /erro no cadastro: erro ao conectar com o servidor/i,
            ),
        ).toBeInTheDocument();
    }, 10000);
});
