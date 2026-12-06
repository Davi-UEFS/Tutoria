import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Notificacao } from '../types';
import NotificacaoCard from './NotificacaoCard';

describe('NotificacaoCard', () => {
    it('renderiza notificação pendente com botão de ação e aciona onAction', async () => {
        const user = userEvent.setup();
        const onAction = vi.fn();
        const notificacao: Notificacao = {
            id: 'n1',
            tipo: 'pendente',
            titulo: 'Autoavaliação pendente',
            descricao: 'Envie sua avaliação até hoje.',
            tempo: 'há 2h',
            badgeLabel: 'Pendente',
            acaoLabel: 'Avaliar agora',
        };

        render(<NotificacaoCard notificacao={notificacao} onAction={onAction} />);

        expect(screen.getByText('Pendente')).toBeInTheDocument();
        expect(screen.getByText('Autoavaliação pendente')).toBeInTheDocument();
        expect(screen.getByText('há 2h')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Avaliar agora' }));
        expect(onAction).toHaveBeenCalledWith(notificacao);
    });

    it('exibe notaValor e botão verde em uma caixa verde para notificação de nota', () => {
        render(
            <NotificacaoCard
                notificacao={{
                    id: 'n2',
                    tipo: 'nota',
                    titulo: 'Nota lançada',
                    descricao: 'Sua nota final foi:',
                    notaValor: '9,2',
                    tempo: 'ontem',
                    badgeLabel: 'Nota',
                    acaoLabel: 'Ver sessão',
                }}
            />,
        );

        expect(screen.getByText('9,2')).toBeInTheDocument();
        const botao = screen.getByRole('button', { name: 'Ver sessão' });
        expect(botao).toHaveClass('MuiButton-contained');
        expect(screen.getByText('Nota lançada').closest('.MuiCard-root')).toHaveStyle({
            backgroundColor: 'rgb(255, 255, 255)',
        });
    });

    it('exibe botão preenchido para notificação de nova sessão disponível', () => {
        render(
            <NotificacaoCard
                notificacao={{
                    id: 'n3',
                    tipo: 'info',
                    titulo: 'Nova sessão disponível',
                    descricao: 'Uma nova sessão foi disponibilizada para sua turma.',
                    tempo: 'agora',
                    badgeLabel: 'Sessão',
                    acaoLabel: 'Ver sessão',
                }}
            />,
        );

        expect(screen.getByRole('button', { name: 'Ver sessão' })).toHaveClass('MuiButton-contained');
    });
});
