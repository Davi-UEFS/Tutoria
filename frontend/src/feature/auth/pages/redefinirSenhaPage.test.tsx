import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { API_BASE_URL } from '../../../shared/services/api';
import RedefinirSenhaPage from './redefinirSenhaPage';

const URL_SOLICITAR = `${API_BASE_URL}/api/recuperacao-senha`;
const URL_REDEFINIR = `${API_BASE_URL}/api/recuperacao-senha/redefinir`;
const EMAIL = 'aluno@uefs.br';

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/redefinir-senha']}>
            <Routes>
                <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
                <Route path="/login" element={<div data-testid="pagina-login" />} />
            </Routes>
        </MemoryRouter>,
    );
}

/** Handler de /redefinir. Devolve a lista de corpos recebidos. */
function mockRedefinir(resposta?: () => Response) {
    const corpos: unknown[] = [];
    server.use(
        http.post(URL_REDEFINIR, async ({ request }) => {
            corpos.push(await request.json());
            return resposta ? resposta() : new HttpResponse(null, { status: 200 });
        }),
    );
    return corpos;
}

/** Handler de reenvio (POST /api/recuperacao-senha). Devolve a lista de corpos recebidos. */
function mockReenvio(status = 200) {
    const corpos: unknown[] = [];
    server.use(
        http.post(URL_SOLICITAR, async ({ request }) => {
            corpos.push(await request.json());
            return status === 200
                ? new HttpResponse(null, { status: 200 })
                : HttpResponse.json({ erro: 'Erro interno do servidor' }, { status });
        }),
    );
    return corpos;
}

const campoCodigo = () => screen.getByPlaceholderText('512207');
const campoSenha = () => screen.getByPlaceholderText('Digite sua nova senha');
const botaoRedefinir = () => screen.getByRole('button', { name: /^redefinir$/i });
const botaoReenviar = () => screen.getByRole('button', { name: /reenviar código/i });

async function preencher(
    user: ReturnType<typeof userEvent.setup>,
    codigo: string,
    senha: string,
) {
    if (codigo) await user.type(campoCodigo(), codigo);
    if (senha) await user.type(campoSenha(), senha);
}

describe('RedefinirSenhaPage (integração)', () => {
    beforeEach(() => {
        server.resetHandlers();
        sessionStorage.clear();
    });

    // ---------------------------------------------------------------
    // Validações do botão "Redefinir" (a API nunca deve ser chamada)
    // ---------------------------------------------------------------

    describe('validações de formulário', () => {
        beforeEach(() => {
            sessionStorage.setItem('recuperacaoEmail', EMAIL);
        });

        it('exige o código', async () => {
            const corpos = mockRedefinir();
            const user = userEvent.setup();
            renderPagina();

            await preencher(user, '', 'senhaNova1');
            await user.click(botaoRedefinir());

            expect(await screen.findByText('Digite o código de redefinição.')).toBeInTheDocument();
            expect(corpos).toHaveLength(0);
        });

        it.each(['12345', '1234567', '12345a', '12 456'])(
            'rejeita o código "%s" (deve ter exatamente 6 números)',
            async (codigoInvalido) => {
                const corpos = mockRedefinir();
                const user = userEvent.setup();
                renderPagina();

                await preencher(user, codigoInvalido, 'senhaNova1');
                await user.click(botaoRedefinir());

                expect(await screen.findByText('O código deve conter 6 números.')).toBeInTheDocument();
                expect(corpos).toHaveLength(0);
            },
        );

        it('exige a nova senha', async () => {
            const corpos = mockRedefinir();
            const user = userEvent.setup();
            renderPagina();

            await preencher(user, '123456', '');
            await user.click(botaoRedefinir());

            expect(await screen.findByText('Digite uma nova senha.')).toBeInTheDocument();
            expect(corpos).toHaveLength(0);
        });

        it('trata senha só com espaços como vazia', async () => {
            const corpos = mockRedefinir();
            const user = userEvent.setup();
            renderPagina();

            await preencher(user, '123456', '      ');
            await user.click(botaoRedefinir());

            expect(await screen.findByText('Digite uma nova senha.')).toBeInTheDocument();
            expect(corpos).toHaveLength(0);
        });

        it('rejeita senha com menos de 6 caracteres', async () => {
            const corpos = mockRedefinir();
            const user = userEvent.setup();
            renderPagina();

            await preencher(user, '123456', '12345');
            await user.click(botaoRedefinir());

            expect(
                await screen.findByText('A senha deve ter no mínimo 6 caracteres.'),
            ).toBeInTheDocument();
            expect(corpos).toHaveLength(0);
        });

        it('mostra apenas o erro do código quando código e senha estão inválidos (ordem das validações)', async () => {
            const user = userEvent.setup();
            renderPagina();

            await preencher(user, '12', '123');
            await user.click(botaoRedefinir());

            expect(await screen.findByText('O código deve conter 6 números.')).toBeInTheDocument();
            expect(
                screen.queryByText('A senha deve ter no mínimo 6 caracteres.'),
            ).not.toBeInTheDocument();
        });
    });

    // ---------------------------------------------------------------
    // Envio para a API
    // ---------------------------------------------------------------

    it('mostra erro de e-mail não identificado quando não há e-mail no sessionStorage', async () => {
        const corpos = mockRedefinir();
        const user = userEvent.setup();
        renderPagina();

        await preencher(user, '123456', 'senhaNova1');
        await user.click(botaoRedefinir());

        expect(
            await screen.findByText('Não foi possível identificar o e-mail.'),
        ).toBeInTheDocument();
        expect(corpos).toHaveLength(0);
        expect(screen.queryByTestId('pagina-login')).not.toBeInTheDocument();
    });

    it('redefine a senha, envia o código como número, limpa o sessionStorage e navega para o login', async () => {
        sessionStorage.setItem('recuperacaoEmail', EMAIL);
        const corpos = mockRedefinir();
        const user = userEvent.setup();
        renderPagina();

        await preencher(user, '123456', 'senhaNova1');
        await user.click(botaoRedefinir());

        expect(await screen.findByTestId('pagina-login')).toBeInTheDocument();

        // codigo precisa ir como number (o DTO do backend espera Integer)
        expect(corpos).toEqual([{ email: EMAIL, codigo: 123456, novaSenha: 'senhaNova1' }]);
        expect(sessionStorage.getItem('recuperacaoEmail')).toBeNull();
    });

    it('mostra a mensagem "message" retornada pelo backend e mantém o e-mail guardado', async () => {
        sessionStorage.setItem('recuperacaoEmail', EMAIL);
        mockRedefinir(() =>
            HttpResponse.json({ message: 'Código expirado, solicite outro.' }, { status: 400 }),
        );
        const user = userEvent.setup();
        renderPagina();

        await preencher(user, '123456', 'senhaNova1');
        await user.click(botaoRedefinir());

        expect(await screen.findByText('Código expirado, solicite outro.')).toBeInTheDocument();
        expect(screen.queryByTestId('pagina-login')).not.toBeInTheDocument();
        // o usuário ainda pode tentar de novo / reenviar o código
        expect(sessionStorage.getItem('recuperacaoEmail')).toBe(EMAIL);
    });

    it('mostra a mensagem "erro" retornada pelo backend quando não há "message"', async () => {
        sessionStorage.setItem('recuperacaoEmail', EMAIL);
        mockRedefinir(() =>
            HttpResponse.json({ erro: 'Código inválido ou expirado.' }, { status: 400 }),
        );
        const user = userEvent.setup();
        renderPagina();

        await preencher(user, '000000', 'senhaNova1');
        await user.click(botaoRedefinir());

        expect(await screen.findByText('Código inválido ou expirado.')).toBeInTheDocument();
    });

    it('usa a mensagem padrão quando o backend não retorna "message" nem "erro"', async () => {
        sessionStorage.setItem('recuperacaoEmail', EMAIL);
        mockRedefinir(() => new HttpResponse(null, { status: 400 }));
        const user = userEvent.setup();
        renderPagina();

        await preencher(user, '123456', 'senhaNova1');
        await user.click(botaoRedefinir());

        expect(await screen.findByText('Código inválido ou expirado.')).toBeInTheDocument();
    });

    // ---------------------------------------------------------------
    // Botão "Reenviar código"
    // ---------------------------------------------------------------

    describe('reenviar código', () => {
        it('reenvia o código para o e-mail guardado e mostra confirmação sem sair da tela', async () => {
            sessionStorage.setItem('recuperacaoEmail', EMAIL);
            const corpos = mockReenvio();
            const user = userEvent.setup();
            renderPagina();

            await user.type(campoCodigo(), '123456');
            await user.click(botaoReenviar());

            expect(await screen.findByText('Novo código enviado!')).toBeInTheDocument();
            expect(corpos).toEqual([{ email: EMAIL }]);
            expect(screen.queryByTestId('pagina-login')).not.toBeInTheDocument();
            // o que o usuário já digitou é preservado e o e-mail continua guardado
            expect(campoCodigo()).toHaveValue('123456');
            expect(sessionStorage.getItem('recuperacaoEmail')).toBe(EMAIL);
        });

        it('mostra erro quando não há e-mail no sessionStorage e não chama a API', async () => {
            const corpos = mockReenvio();
            const user = userEvent.setup();
            renderPagina();

            await user.click(botaoReenviar());

            expect(
                await screen.findByText('Não foi possível identificar o e-mail.'),
            ).toBeInTheDocument();
            expect(corpos).toHaveLength(0);
        });

        it('mostra erro quando o reenvio falha', async () => {
            sessionStorage.setItem('recuperacaoEmail', EMAIL);
            mockReenvio(500);
            const user = userEvent.setup();
            renderPagina();

            await user.click(botaoReenviar());

            expect(
                await screen.findByText('Não foi possível reenviar o código.'),
            ).toBeInTheDocument();
            expect(screen.queryByText('Novo código enviado!')).not.toBeInTheDocument();
        });
    });

    // ---------------------------------------------------------------
    // Limpeza das mensagens entre ações
    // ---------------------------------------------------------------

    it('a mensagem de sucesso do reenvio some ao clicar em "Redefinir" com dados inválidos', async () => {
        sessionStorage.setItem('recuperacaoEmail', EMAIL);
        mockReenvio();
        const user = userEvent.setup();
        renderPagina();

        await user.click(botaoReenviar());
        expect(await screen.findByText('Novo código enviado!')).toBeInTheDocument();

        await user.click(botaoRedefinir());

        expect(await screen.findByText('Digite o código de redefinição.')).toBeInTheDocument();
        expect(screen.queryByText('Novo código enviado!')).not.toBeInTheDocument();
    });

    it('a mensagem de erro some ao reenviar o código com sucesso', async () => {
        sessionStorage.setItem('recuperacaoEmail', EMAIL);
        mockReenvio();
        const user = userEvent.setup();
        renderPagina();

        await user.click(botaoRedefinir());
        expect(await screen.findByText('Digite o código de redefinição.')).toBeInTheDocument();

        await user.click(botaoReenviar());

        expect(await screen.findByText('Novo código enviado!')).toBeInTheDocument();
        expect(screen.queryByText('Digite o código de redefinição.')).not.toBeInTheDocument();
    });
});