import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import LandingPage from './page'; // Ajuste o path conforme sua estrutura

// Função auxiliar para renderizar a página com o Router, assim como você fez no cadastro
function renderPagina() {
    return render(
        <MemoryRouter initialEntries={['/']}>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<div data-testid="pagina-login" />} />
                <Route path="/cadastro" element={<div data-testid="pagina-cadastro" />} />
            </Routes>
        </MemoryRouter>
    );
}

describe('LandingPage (Integração)', () => {

    // 0 = Header, 1 = HeroSection, 2 = NavDrawer
    const botoescomecaragora = [0, 1, 2];
    const botoesentrar = [0, 1];

    it.each(botoescomecaragora)(
        'deve navegar para a tela de cadastro ao clicar no botão de índice %i',
        async (indice) => {
            const user = userEvent.setup();
            renderPagina();

            // É bom clicar em "Abrir menu" primeiro, se não o NavDrawer pode não renderizar o 3º botão.
            await user.click(screen.getByRole('button', { name: /abrir menu/i }));

            // Busca todos os botões "Comece agora" visíveis no DOM
            // Pelo que vi, o JSDOM não enxerga CSS, então fica tudo renderizado, mesmo que devesse estar ocultado.
            const botoesCadastro = await screen.findAllByRole('button', { name: /comece agora/i });

            // Onde o teste acontece de fato. Testa o do Header, depois o do Hero e por fim o do Drawer.
            await user.click(botoesCadastro[indice]);

            expect(await screen.findByTestId('pagina-cadastro')).toBeInTheDocument();
        }
    );

    it.each(botoesentrar)(
        'deve navegar para a tela de login ao clicar no botão de índice %i', async (indice) => {
        const user = userEvent.setup();
        renderPagina();

        await user.click(screen.getByRole('button', { name: /abrir menu/i }));

        const botoesEntrar = await screen.findAllByRole('button', { name: /entrar/i });
        await user.click(botoesEntrar[indice]);

        expect(await screen.getByTestId('pagina-login')).toBeInTheDocument()

    })

    it('deve abrir o menu lateral ao clicar no botão de menu hamburguer', async () => {
        const user = userEvent.setup();
        renderPagina();

        const menuButton = screen.getByRole('button', { name: /abrir menu/i });

        await user.click(menuButton);

        const botaoFechar = await screen.findByRole('button', { name: /fechar menu/i });
        expect(botaoFechar).toBeInTheDocument();
    });

    it('deve fechar o menu lateral', async () => {
        const user = userEvent.setup();
        renderPagina();

        const menuButton = screen.getByRole('button', { name: /abrir menu/i });

        await user.click(menuButton);

        const botaoFechar = await screen.findByRole('button', { name: /fechar menu/i });
        await user.click(botaoFechar);

        await waitFor(() => {
            expect(screen.queryByRole('button', { name: /fechar menu/i })).not.toBeInTheDocument();
        });

    });
});