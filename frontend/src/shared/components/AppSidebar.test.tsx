import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AppSidebar from './AppSidebar';

describe('AppSidebar', () => {
    const originalLocation = window.location;

    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: originalLocation,
        });
        localStorage.clear();
    });

    it('exibe opções de estudante, seleciona abas, inicia tutorial e fecha o menu', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        const onSelectTab = vi.fn();
        const onAddTurma = vi.fn();
        const onStartTutorial = vi.fn();

        render(
            <AppSidebar
                open
                onClose={onClose}
                onSelectTab={onSelectTab}
                onAddTurma={onAddTurma}
                onStartTutorial={onStartTutorial}
                userName="Ana Silva"
                userRole="Estudante"
                notificationCount={2}
            />,
        );

        expect(screen.getByText('Ana Silva')).toBeInTheDocument();
        expect(screen.getByText('Estudante')).toBeInTheDocument();
        expect(screen.getByText('Minhas turmas')).toBeInTheDocument();
        expect(screen.getByText('Desempenho')).toBeInTheDocument();
        expect(screen.getByText('Notificações')).toBeInTheDocument();
        expect(screen.getByLabelText('Há notificações não visualizadas')).toBeInTheDocument();
        expect(screen.getByText('Perfil')).toBeInTheDocument();

        await user.click(screen.getByText('Desempenho'));
        expect(onSelectTab).toHaveBeenCalledWith('desempenho');
        expect(onClose).toHaveBeenCalledTimes(1);

        await user.click(screen.getByText('Notificações'));
        expect(onSelectTab).toHaveBeenCalledWith('notificacoes');
        expect(onClose).toHaveBeenCalledTimes(2);

        await user.click(screen.getByRole('button', { name: 'Adicionar turma' }));
        expect(onAddTurma).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(3);

        await user.click(screen.getByRole('button', { name: 'Tutorial do sistema' }));
        expect(onStartTutorial).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(4);
    });

    it('adapta rótulos e itens para Professor e Administrador', () => {
        const { rerender } = render(
            <AppSidebar open onClose={vi.fn()} userName="Prof. Marcos" userRole="Professor" />,
        );

        expect(screen.queryByText('Desempenho')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Criar turma' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();

        rerender(
            <AppSidebar open onClose={vi.fn()} userName="Admin" userRole="Administrador" />,
        );

        expect(screen.queryByText('Minhas turmas')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Tutorial do sistema' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeInTheDocument();
    });

    it('limpa @token e @user e redireciona para /login ao clicar em Sair', async () => {
        const user = userEvent.setup();
        localStorage.setItem('@token', 'jwt');
        localStorage.setItem('@user', JSON.stringify({ nome: 'Ana' }));

        const fakeLocation = { ...originalLocation, href: '' };
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: fakeLocation,
        });

        render(<AppSidebar open onClose={vi.fn()} />);

        await user.click(screen.getByRole('button', { name: 'Sair' }));

        expect(localStorage.getItem('@token')).toBeNull();
        expect(localStorage.getItem('@user')).toBeNull();
        expect(fakeLocation.href).toBe('/login');
    });
});
