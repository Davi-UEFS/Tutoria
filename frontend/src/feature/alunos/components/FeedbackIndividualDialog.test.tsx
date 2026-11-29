import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FeedbackIndividualDialog, { type FeedbackSelecionado } from './FeedbackIndividualDialog';

const feedbackBase: FeedbackSelecionado = {
    sessao: {
        id: 's1',
        problemaId: 'p1',
        dataPlanejada: '2026-05-10',
        status: 'CONCLUIDA',
        autoavaliacao: false,
        avaliacaoPares: false,
    },
    numero: '02',
    problema: 'Arquitetura Limpa',
    tutorNome: 'Prof. Ricardo',
    tutorFotoPerfilUrl: null,
    texto: 'Boa liderança durante a discussão.',
};

describe('FeedbackIndividualDialog', () => {
    it('não renderiza conteúdo quando feedback é null', () => {
        render(<FeedbackIndividualDialog feedback={null} onClose={vi.fn()} />);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('exibe dados do tutor, sessão, feedback e aciona onClose ao fechar', async () => {
        const user = userEvent.setup();
        const onClose = vi.fn();

        render(<FeedbackIndividualDialog feedback={feedbackBase} onClose={onClose} />);

        expect(screen.getByRole('heading', { name: 'Prof. Ricardo' })).toBeInTheDocument();
        expect(screen.getByText('SESSÃO 02 - ARQUITETURA LIMPA')).toBeInTheDocument();
        expect(screen.getByText('PRIVADO')).toBeInTheDocument();
        expect(screen.getByText('Boa liderança durante a discussão.')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Fechar' }));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('exibe mensagem padrão quando o texto é vazio ou só espaços e preserva data inválida', () => {
        render(
            <FeedbackIndividualDialog
                feedback={{
                    ...feedbackBase,
                    sessao: { ...feedbackBase.sessao, dataPlanejada: 'data-invalida' },
                    texto: '   ',
                }}
                onClose={vi.fn()}
            />,
        );

        expect(screen.getByText('data-invalida')).toBeInTheDocument();
        expect(
            screen.getByText('Nenhum feedback individual foi registrado até o momento.'),
        ).toBeInTheDocument();
    });
});
