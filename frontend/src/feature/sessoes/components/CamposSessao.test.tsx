import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CamposSessao } from './CamposSessao';

const anoAtual = new Date().getFullYear();

describe('CamposSessao', () => {
    it('alterna modelo de avaliação e switches de autoavaliação e avaliação em pares', async () => {
        const user = userEvent.setup();
        const setModeloAvaliacao = vi.fn();
        const setAutoavaliacao = vi.fn();
        const setAvaliacaoPares = vi.fn();

        render(
            <CamposSessao
                problemas={[{ id: 'p1', titulo: 'Problema 1' }]}
                problemaId="p1"
                setProblemaId={vi.fn()}
                data={`${anoAtual}-05-10`}
                setData={vi.fn()}
                autoavaliacao={false}
                setAutoavaliacao={setAutoavaliacao}
                avaliacaoPares={true}
                setAvaliacaoPares={setAvaliacaoPares}
                modeloAvaliacao="RUBRICAS"
                setModeloAvaliacao={setModeloAvaliacao}
            />,
        );

        expect(screen.queryByRole('alert')).not.toBeInTheDocument();

        await user.click(screen.getByLabelText('Avaliação direta'));
        expect(setModeloAvaliacao).toHaveBeenCalledWith('DIRETA');

        await user.click(screen.getByLabelText('Autoavaliação'));
        expect(setAutoavaliacao).toHaveBeenCalledWith(true);

        await user.click(screen.getByLabelText('Avaliação em pares'));
        expect(setAvaliacaoPares).toHaveBeenCalledWith(false);
    });

    it('exibe alerta informativo quando a data selecionada pertence a outro ano', () => {
        const outroAno = anoAtual + 2;

        render(
            <CamposSessao
                problemas={[{ id: 'p1', titulo: 'Problema 1' }]}
                problemaId="p1"
                setProblemaId={vi.fn()}
                data={`${outroAno}-03-15`}
                setData={vi.fn()}
                autoavaliacao={false}
                setAutoavaliacao={vi.fn()}
                avaliacaoPares={false}
                setAvaliacaoPares={vi.fn()}
                modeloAvaliacao="RUBRICAS"
                setModeloAvaliacao={vi.fn()}
            />,
        );

        expect(screen.getByRole('alert')).toHaveTextContent(
            `A data escolhida é do ano ${outroAno}; confira se está correto.`,
        );
    });
});
