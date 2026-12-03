import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LayoutComponentLogado from './LayoutComponentLogado';

vi.mock('../hooks/query/useBuscarMeuPerfil', () => ({
    useBuscarMeuPerfil: () => ({ data: undefined }),
}));

vi.mock('../../feature/alunos/hooks/useContagemNotificacoesAluno', () => ({
    useContagemNotificacoesAluno: () => ({ data: 0 }),
}));

describe('LayoutComponentLogado', () => {
    it.each([
        ['/aluno/notificacoes', 'Notificações'],
        ['/aluno/desempenho', 'Desempenho'],
        ['/perfil', 'Perfil'],
    ])('destaca %s como item ativo da barra lateral', async (path, activeItem) => {
        localStorage.setItem('@user', JSON.stringify({
            id: 'aluna-1',
            nome: 'Ana',
            tipo: 'ALUNO',
        }));
        localStorage.setItem('@tutorial-tutore:aluno:aluna-1', 'concluido');

        const user = userEvent.setup();
        render(
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route element={<LayoutComponentLogado />}>
                        <Route path="/aluno/notificacoes" element={<div>Notificações da aluna</div>} />
                        <Route path="/aluno/desempenho" element={<div>Desempenho da aluna</div>} />
                        <Route path="/perfil" element={<div>Perfil da aluna</div>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );

        await user.click(screen.getByRole('button', { name: 'Abrir menu de navegação' }));

        expect(screen.getByRole('button', { name: activeItem })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('button', { name: 'Minhas turmas' })).not.toHaveAttribute('aria-current', 'page');
    });
});
