import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import AppHeader from './AppHeader';

describe('AppHeader', () => {
    it('navega para homePath ao clicar no logo e chama onMenuClick ao clicar no botão de menu', async () => {
        const user = userEvent.setup();
        const onMenuClick = vi.fn();

        render(
            <MemoryRouter initialEntries={['/perfil']}>
                <Routes>
                    <Route
                        path="/perfil"
                        element={
                            <AppHeader
                                userName="Julia Costa"
                                homePath="/professor/turmas"
                                onMenuClick={onMenuClick}
                            />
                        }
                    />
                    <Route path="/professor/turmas" element={<div>Home Professor</div>} />
                </Routes>
            </MemoryRouter>,
        );

        await user.click(screen.getByRole('button', { name: 'Abrir menu de navegação' }));
        expect(onMenuClick).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('img', { name: /Tutoria Logo Vertical/i }));
        expect(screen.getByText('Home Professor')).toBeInTheDocument();
    });
});
