    import { render, screen, waitFor } from '@testing-library/react';
    import userEvent from '@testing-library/user-event';
    import { describe, it, expect, vi, beforeEach } from 'vitest';
    import { MemoryRouter, Routes, Route } from 'react-router-dom';
    import { http, HttpResponse } from 'msw';
    import { server } from '../mocks/server';
    import { erroBackend } from '../mocks/handlers';
    import CadastroAlunoPage from './cadastroAlunoPage';
    import { File as NodeFile } from 'node:buffer';


    // A página usa window.alert() para feedback — não é o ideal para acessibilidade/teste,
    // mas por ora espionamos ele. Vale sugerir trocar por um Snackbar/Alert do MUI depois.
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});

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
    }

    function renderPagina() {
        return render(
            <MemoryRouter initialEntries={['/cadastro']}>
                <Routes>
                    <Route path="/cadastro" element={<CadastroAlunoPage />} />
                    <Route
                        path="/"
                        element={<div data-testid="pagina-inicial" />}
                    />
                </Routes>
            </MemoryRouter>,
        );
    }


    describe('CadastroAlunoPage (integração)', () => {
        beforeEach(() => {
            alertMock.mockClear();
        });

        // Temporário. Só para testar o ambiente de testes.
        it('usa File nativo no ambiente de testes', () => {
            const arquivo = new File(['teste'], 'teste.png', {
                type: 'image/png',
            });

            expect(arquivo).toBeInstanceOf(NodeFile);
            expect(arquivo.constructor).toBe(NodeFile);
        });


        it('cadastra com sucesso e navega para a tela inicial', async () => {
            const user = userEvent.setup();
            renderPagina();

            await preencherFormularioValido(user);
            await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

            // handleSubmit é assíncrono (await fetch); waitFor aguarda o alert() aparecer.
            await waitFor(() => {
                expect(alertMock).toHaveBeenCalledWith(expect.stringContaining('sucesso'));
            });
            expect(
                await screen.findByTestId('pagina-inicial'),
            ).toBeInTheDocument();

        });

        it('não envia o formulário quando as senhas não coincidem', async () => {
            const user = userEvent.setup();
            renderPagina();

            await preencherFormularioValido(user);
            // Sobrescreve a confirmação para divergir da senha
            const confirmar = screen.getByPlaceholderText('Repetir senha');
            await user.clear(confirmar);
            await user.type(confirmar, 'outraSenha');

            await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

            expect(alertMock).toHaveBeenCalledWith('As senhas não coincidem!');
            // Verifica se não foi para a pagina inicial
            expect(
                screen.queryByTestId('pagina-inicial'),
            ).not.toBeInTheDocument();

        });

        it('não envia o formulário quando a foto não foi selecionada', async () => {
            const user = userEvent.setup();
            renderPagina();

            // Preenche tudo, exceto a foto
            await user.type(screen.getByPlaceholderText('Ex: Rafael Silva Santos'), 'Rafael Silva Santos');
            await user.type(screen.getByPlaceholderText('24159805'), '24159805');
            await user.type(screen.getByPlaceholderText('nome@uefs.br'), 'rafael@uefs.br');
            await user.type(screen.getByPlaceholderText('Mínimo 6 caracteres'), 'senha123');
            await user.type(screen.getByPlaceholderText('Repetir senha'), 'senha123');

            await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

            expect(alertMock).toHaveBeenCalledWith(
                'A fotografia de perfil é obrigatória para o carômetro.',
            );
            // Verifica se não foi para a pagina inicial
            expect(
                screen.queryByTestId('pagina-inicial'),
            ).not.toBeInTheDocument();

        });

        it('mostra a mensagem de erro do backend quando o cadastro falha (ex.: e-mail duplicado)', async () => {
            // Formato real confirmado no GlobalExceptionHandler: { "erro": "..." }, status 409.
            server.use(erroBackend('E-mail já cadastrado', 409));

            const user = userEvent.setup();
            renderPagina();

            await preencherFormularioValido(user);
            await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

            // Este teste falha HOJE por dois motivos, não só a URL:
            // CadastroAlunoPage.tsx lê errorData.message, mas o backend manda errorData.erro.
            // Enquanto isso não for corrigido, o alert sempre mostra o texto genérico de fallback.
            await waitFor(() => {
                expect(alertMock).toHaveBeenCalledWith(
                    expect.stringContaining('E-mail já cadastrado'),
                );
            });
            // Verifica se não foi para a pagina inicial
            expect(
                screen.queryByTestId('pagina-inicial'),
            ).not.toBeInTheDocument();

        });

        it('não deixa selecionar foto maior que o limite do backend (1MB)', async () => {
            renderPagina();

            // TODO: hoje o AppPhotoUpload usa maxSizeMB=5 por padrão, mas o backend rejeita
            // acima de 1MB. Este teste documenta o comportamento ATUAL (5MB é aceito no front),
            // não o desejado. Depois de alinhar o limite (passar maxSizeMB={1} para o
            // AppPhotoUpload em CadastroAlunoPage), inverta a expectativa abaixo.
            const arquivoDe2MB = new File([new Uint8Array(2 * 1024 * 1024)], 'grande.png', {
                type: 'image/png',
            });
            const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
            await userEvent.upload(fileInput, arquivoDe2MB);

            // Hoje isso passa pela validação do AppPhotoUpload (limite de 5MB), sem erro visível
            expect(screen.queryByText(/arquivo muito grande/i)).not.toBeInTheDocument();
        });

        it('mostra o texto genérico de fallback em erro de validação (@Valid), não o motivo real', async () => {
            // O GlobalExceptionHandler devolve erro de validação como um MAPA POR CAMPO,
            // ex.: { "email": "O email deve ser válido" } — sem chave "erro" nem "message".
            // Como CadastroAlunoPage.tsx só olha errorData.message, o usuário nunca vê o motivo
            // real, mesmo depois de corrigido o bug da chave "erro" do teste anterior.
            // Este teste documenta essa lacuna; não é (ainda) o comportamento desejado.
            server.use(
                http.post('http://localhost:8080/api/usuarios/alunos', () =>
                    HttpResponse.json({ email: 'O email deve ser válido' }, { status: 400 }),
                ),
            );

            const user = userEvent.setup();
            renderPagina();

            await preencherFormularioValido(user);
            await user.click(screen.getByRole('button', { name: /concluir o meu cadastro/i }));

            await waitFor(() => {
                expect(alertMock).toHaveBeenCalledWith(
                    expect.stringContaining('Verifique os dados enviados'),
                );
            });
        });
    });