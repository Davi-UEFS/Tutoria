import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { API_BASE_URL } from '../../../shared/services/api';
import RecuperarSenhaPage from './RecuperarSenhaPage';

const URL_SOLICITAR = `${API_BASE_URL}/api/recuperacao-senha`;

function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/recuperar-senha']}>
            <Routes>
                <Route path="/recuperar-senha" element={<RecuperarSenhaPage />} />
                <Route
                    path="/redefinir-senha"
                    element={<div data-testid="pagina-redefinir-senha" />}
                />
            </Routes>
        </MemoryRouter>,
    );
}

/** Registra o handler do endpoint e devolve a lista de corpos recebidos. */
function mockSolicitar(status = 200) {
    const corpos: unknown[] = [];
    server.use(
        http.post(URL_SOLICITAR, async ({ request }) => {
            corpos.push(await request.json());
            if (status === 200) {
                return new HttpResponse(null, { status: 200 });
            }
            return HttpResponse.json({ erro: 'Erro interno do servidor' }, { status });
        }),
    );
    return corpos;
}

const campoEmail = () => screen.getByPlaceholderText('nome@exemplo.com');
const botaoSolicitar = () => screen.getByRole('button', { name: /solicitar redefinição/i });

describe('RecuperarSenhaPage (integração)', () => {
    beforeEach(() => {
        server.resetHandlers();
        sessionStorage.clear();
    });

    it('mostra erro quando o e-mail está vazio e não chama a API', async () => {
        const corpos = mockSolicitar();
        const user = userEvent.setup();
        renderPagina();

        await user.click(botaoSolicitar());

        expect(await screen.findByText('E-mail é obrigatório.')).toBeInTheDocument();
        expect(corpos).toHaveLength(0);
        expect(screen.queryByTestId('pagina-redefinir-senha')).not.toBeInTheDocument();
        expect(sessionStorage.getItem('recuperacaoEmail')).toBeNull();
    });

    it.each(['semarroba.com', 'sem@ponto', 'abc'])(
        'mostra erro de formato para o e-mail "%s" e não chama a API',
        async (emailInvalido) => {
            const corpos = mockSolicitar();
            const user = userEvent.setup();
            renderPagina();

            await user.type(campoEmail(), emailInvalido);
            await user.click(botaoSolicitar());

            expect(await screen.findByText('Digite um e-mail válido.')).toBeInTheDocument();
            expect(corpos).toHaveLength(0);
            expect(screen.queryByTestId('pagina-redefinir-senha')).not.toBeInTheDocument();
            expect(sessionStorage.getItem('recuperacaoEmail')).toBeNull();
        },
    );

    it('solicita a recuperação, guarda o e-mail no sessionStorage e navega para redefinir senha', async () => {
        const corpos = mockSolicitar();
        const user = userEvent.setup();
        renderPagina();

        await user.type(campoEmail(), 'aluno@uefs.br');
        await user.click(botaoSolicitar());

        expect(await screen.findByTestId('pagina-redefinir-senha')).toBeInTheDocument();
        expect(corpos).toEqual([{ email: 'aluno@uefs.br' }]);
        expect(sessionStorage.getItem('recuperacaoEmail')).toBe('aluno@uefs.br');
    });

    it('envia e guarda o e-mail sem espaços nas pontas', async () => {
        const corpos = mockSolicitar();
        const user = userEvent.setup();
        renderPagina();

        await user.type(campoEmail(), '  aluno@uefs.br  ');
        await user.click(botaoSolicitar());

        expect(await screen.findByTestId('pagina-redefinir-senha')).toBeInTheDocument();
        expect(corpos).toEqual([{ email: 'aluno@uefs.br' }]);
        expect(sessionStorage.getItem('recuperacaoEmail')).toBe('aluno@uefs.br');
    });

    it('mostra mensagem de erro, não navega e não guarda o e-mail quando a API falha', async () => {
        mockSolicitar(500);
        const user = userEvent.setup();
        renderPagina();

        await user.type(campoEmail(), 'aluno@uefs.br');
        await user.click(botaoSolicitar());

        expect(
            await screen.findByText('Não foi possível solicitar a recuperação.'),
        ).toBeInTheDocument();
        expect(screen.queryByTestId('pagina-redefinir-senha')).not.toBeInTheDocument();
        expect(sessionStorage.getItem('recuperacaoEmail')).toBeNull();
    });

    it('limpa o erro anterior ao tentar novamente com um e-mail válido', async () => {
        const corpos = mockSolicitar();
        const user = userEvent.setup();
        renderPagina();

        await user.click(botaoSolicitar());
        expect(await screen.findByText('E-mail é obrigatório.')).toBeInTheDocument();

        await user.type(campoEmail(), 'aluno@uefs.br');
        await user.click(botaoSolicitar());

        expect(await screen.findByTestId('pagina-redefinir-senha')).toBeInTheDocument();
        expect(corpos).toHaveLength(1);
    });
});