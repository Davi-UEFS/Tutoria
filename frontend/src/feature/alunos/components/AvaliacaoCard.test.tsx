import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AvaliacaoCard, type AvaliacaoCardUsuario } from './AvaliacaoCard';

const usuarioSelf: AvaliacaoCardUsuario = {
    id: 'u1',
    nome: 'Julia Lima',
    isSelf: true,
    nota: null,
    justificativa: '',
};

describe('AvaliacaoCard', () => {
    it('exibe badge "Eu", subtítulo padrão e aviso quando nota é nula', () => {
        render(
            <AvaliacaoCard
                usuario={usuarioSelf}
                onNotaChange={vi.fn()}
                onJustificativaChange={vi.fn()}
            />,
        );

        expect(screen.getByText('Eu')).toBeInTheDocument();
        expect(screen.getByText('Sua participação')).toBeInTheDocument();
        expect(screen.getByText('—')).toBeInTheDocument();
        expect(screen.getByText('Selecione uma nota de 0 a 10.')).toBeInTheDocument();
        expect(screen.getByText('0/2000 caracteres')).toBeInTheDocument();
    });

    it('formata nota decimal, dispara onJustificativaChange e respeita modo readOnly', () => {
        const onJustificativaChange = vi.fn();

        const { rerender } = render(
            <AvaliacaoCard
                usuario={{
                    id: 'u2',
                    nome: 'Pedro Alves',
                    isSelf: false,
                    nota: 8.5,
                    justificativa: 'Boa contribuição',
                }}
                onNotaChange={vi.fn()}
                onJustificativaChange={onJustificativaChange}
            />,
        );

        expect(screen.queryByText('Eu')).not.toBeInTheDocument();
        expect(screen.getByText('Colega de turma')).toBeInTheDocument();
        expect(screen.getByText('8,5')).toBeInTheDocument();
        expect(screen.queryByText('Selecione uma nota de 0 a 10.')).not.toBeInTheDocument();
        expect(screen.getByText('16/2000 caracteres')).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText('Justificativa (opcional)'), {
            target: { value: 'Novo texto' },
        });
        expect(onJustificativaChange).toHaveBeenCalledWith('Novo texto');

        rerender(
            <AvaliacaoCard
                usuario={{ ...usuarioSelf, nota: null }}
                onNotaChange={vi.fn()}
                onJustificativaChange={onJustificativaChange}
                readOnly
            />,
        );

        expect(screen.getByLabelText('Justificativa (opcional)')).toBeDisabled();
        expect(screen.queryByText('Selecione uma nota de 0 a 10.')).not.toBeInTheDocument();
    });
});
