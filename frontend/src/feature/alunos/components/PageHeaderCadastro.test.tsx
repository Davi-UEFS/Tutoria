import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import PageHeaderCadastro from './PageHeaderCadastro';

describe('PageHeaderCadastro', () => {
    it('navega para / ao clicar no logo e para /login ao clicar em "Já tenho uma conta"', async () => {
        const user = userEvent.setup();

        const { unmount } = render(
            <MemoryRouter initialEntries={['/cadastro']}>
                <Routes>
                    <Route path="/cadastro" element={<PageHeaderCadastro />} />
                    <Route path="/" element={<div>Página Inicial</div>} />
                    <Route path="/login" element={<div>Tela de Login</div>} />
                </Routes>
            </MemoryRouter>,
        );

        await user.click(screen.getByRole('button', { name: 'Ir para a página inicial' }));
        expect(screen.getByText('Página Inicial')).toBeInTheDocument();
        unmount();

        render(
            <MemoryRouter initialEntries={['/cadastro']}>
                <Routes>
                    <Route path="/cadastro" element={<PageHeaderCadastro />} />
                    <Route path="/login" element={<div>Tela de Login</div>} />
                </Routes>
            </MemoryRouter>,
        );

        await user.click(screen.getByRole('button', { name: 'Já tenho uma conta' }));
        expect(screen.getByText('Tela de Login')).toBeInTheDocument();
    });
});
