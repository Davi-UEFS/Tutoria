import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import LayoutComponent from './LayoutComponent';

describe('LayoutComponent', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        localStorage.clear();
    });

    it('renderiza conteúdo do Outlet, footer e abre sidebar com dados do administrador salvos no localStorage', async () => {
        localStorage.setItem('@user', JSON.stringify({ nome: 'Coord. Maria' }));
        const user = userEvent.setup();

        render(
            <MemoryRouter initialEntries={['/admin/tutores']}>
                <Routes>
                    <Route element={<LayoutComponent />}>
                        <Route path="/admin/tutores" element={<div>Lista de Tutores</div>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );

        expect(screen.getByText('Lista de Tutores')).toBeInTheDocument();
        expect(screen.getByText('Tutoria · Apoio à aprendizagem PBL')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Abrir menu de navegação' }));
        expect(screen.getByText('Coord. Maria')).toBeInTheDocument();
        expect(screen.getByText('Administrador')).toBeInTheDocument();
    });

    it('usa fallback "Administrador" quando @user no localStorage está inválido', async () => {
        localStorage.setItem('@user', '{json-invalido');
        const user = userEvent.setup();

        render(
            <MemoryRouter initialEntries={['/admin/tutores']}>
                <Routes>
                    <Route element={<LayoutComponent />}>
                        <Route path="/admin/tutores" element={<div>Painel</div>} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );

        await user.click(screen.getByRole('button', { name: 'Abrir menu de navegação' }));
        expect(screen.getAllByText('Administrador').length).toBeGreaterThanOrEqual(2);
    });
});
