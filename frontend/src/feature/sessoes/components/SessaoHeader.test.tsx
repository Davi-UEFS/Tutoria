import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { SessaoHeader } from './SessaoHeader';

describe('SessaoHeader', () => {
    it('renderiza os dados informados e aciona a função de avaliação ao clicar', async () => {
        const onIniciarAvaliacaoMock = vi.fn();
        const user = userEvent.setup();

        render(
            <SessaoHeader 
                titulo="Sessão Principal"
                data="14/10/2026"
                hora="Em andamento"
                onIniciarAvaliacao={onIniciarAvaliacaoMock}
            />
        );

        expect(screen.getByText('Sessão Principal')).toBeInTheDocument();
        expect(screen.getByText('14/10/2026 · Em andamento')).toBeInTheDocument();

        const botao = screen.getByRole('button', { name: /Iniciar avaliação/i });
        await user.click(botao);

        expect(onIniciarAvaliacaoMock).toHaveBeenCalledTimes(1);
    });

    it('desabilita o botão quando a prop desabilitado for true', () => {
        render(
            <SessaoHeader 
                titulo="Sessão" data="14/10" hora="14:00" 
                onIniciarAvaliacao={vi.fn()} desabilitado={true} 
            />
        );

        const botao = screen.getByRole('button', { name: /Iniciar avaliação/i });
        expect(botao).toBeDisabled();
    });
});