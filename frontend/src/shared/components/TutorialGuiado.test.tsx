import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TutorialGuiado from './TutorialGuiado';

class ResizeObserverMock {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
}

describe('TutorialGuiado', () => {
    const originalResizeObserver = globalThis.ResizeObserver;

    beforeEach(() => {
        globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
        vi.spyOn(window, 'scrollBy').mockImplementation(() => {});
    });

    afterEach(() => {
        globalThis.ResizeObserver = originalResizeObserver;
        vi.restoreAllMocks();
    });

    it('não renderiza o diálogo quando aberto é false', () => {
        render(<TutorialGuiado aberto={false} papel="aluno" onFechar={vi.fn()} />);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('mantém o destaque circular quando o elemento-alvo é circular', () => {
        render(
            <>
                <button
                    data-tutorial="aluno-boas-vindas"
                    style={{ borderRadius: '50%', width: 48, height: 48 }}
                />
                <TutorialGuiado aberto papel="aluno" onFechar={vi.fn()} />
            </>,
        );

        const destaque = screen
            .getByRole('presentation')
            .querySelector('svg path');

        expect(destaque).not.toBeNull();
        if (destaque) {
            expect(destaque.getAttribute('d')).toContain('Q');
        }
    });

    it('percorre todas as etapas do tutorial de aluno, permite voltar e conclui fechando', async () => {
        const user = userEvent.setup();
        const onFechar = vi.fn();

        render(<TutorialGuiado aberto papel="aluno" onFechar={onFechar} />);

        expect(screen.getByText('Tutoré · Etapa 1 de 3')).toBeInTheDocument();
        expect(screen.getByText('Boas-vindas!')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Voltar' })).not.toBeInTheDocument();

        // Avança para etapa 2
        await user.click(screen.getByRole('button', { name: 'Próximo' }));
        expect(screen.getByText('Tutoré · Etapa 2 de 3')).toBeInTheDocument();
        expect(screen.getByText('Suas turmas')).toBeInTheDocument();

        // Volta para etapa 1
        await user.click(screen.getByRole('button', { name: 'Voltar' }));
        expect(screen.getByText('Tutoré · Etapa 1 de 3')).toBeInTheDocument();

        // Avança até etapa 3 e conclui
        await user.click(screen.getByRole('button', { name: 'Próximo' }));
        await user.click(screen.getByRole('button', { name: 'Próximo' }));
        expect(screen.getByText('Tutoré · Etapa 3 de 3')).toBeInTheDocument();
        expect(screen.getByText('Entre em uma turma')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Concluir' }));
        expect(onFechar).toHaveBeenCalledTimes(1);
    });

    it('exibe textos específicos para o papel tutor e fecha ao pressionar Escape ou clicar em Sair', async () => {
        const user = userEvent.setup();
        const onFechar = vi.fn();

        render(<TutorialGuiado aberto papel="tutor" onFechar={onFechar} />);

        expect(screen.getByText(/organiza suas turmas/i)).toBeInTheDocument();

        fireEvent.keyDown(window, { key: 'Escape' });
        expect(onFechar).toHaveBeenCalledTimes(1);

        await user.click(screen.getByRole('button', { name: 'Sair do tutorial' }));
        expect(onFechar).toHaveBeenCalledTimes(2);
    });
});
