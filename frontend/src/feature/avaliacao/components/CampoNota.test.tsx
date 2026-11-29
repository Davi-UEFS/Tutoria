import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import CampoNota from './CampoNota';

describe('CampoNota', () => {
    it('exibe helper padrão quando nota é undefined e formata aproveitamento/pontos quando preenchida', () => {
        const { rerender } = render(
            <CampoNota
                nome="Participação"
                nota={undefined}
                peso={40}
                disabled={false}
                onChange={vi.fn()}
                onBlur={vi.fn()}
            />,
        );

        expect(screen.getByLabelText('Nota de Participação')).toHaveValue('');
        expect(screen.getByText('Aceita notas decimais, como 8,3.')).toBeInTheDocument();

        rerender(
            <CampoNota
                nome="Participação"
                nota={8.5}
                peso={40}
                disabled={false}
                onChange={vi.fn()}
                onBlur={vi.fn()}
            />,
        );

        expect(screen.getByLabelText('Nota de Participação')).toHaveValue('8,5');
        expect(
            screen.getByText(/85% de aproveitamento · 3,4 ponto\(s\) na nota do tutor/),
        ).toBeInTheDocument();
    });

    it('aceita entrada decimal com vírgula ou ponto e rejeita valores inválidos ou fora de 0 a 10', () => {
        const onChange = vi.fn();

        render(
            <CampoNota
                nome="Discussão"
                nota={undefined}
                peso={50}
                disabled={false}
                onChange={onChange}
                onBlur={vi.fn()}
            />,
        );

        const input = screen.getByLabelText('Nota de Discussão');

        fireEvent.change(input, { target: { value: '7,5' } });
        expect(onChange).toHaveBeenLastCalledWith(7.5);
        expect(screen.queryByText('Informe uma nota de 0 a 10.')).not.toBeInTheDocument();

        fireEvent.change(input, { target: { value: '10.1' } });
        expect(onChange).toHaveBeenLastCalledWith(undefined);
        expect(screen.getByText('Informe uma nota de 0 a 10.')).toBeInTheDocument();

        fireEvent.change(input, { target: { value: '-1' } });
        expect(onChange).toHaveBeenLastCalledWith(undefined);
        expect(screen.getByText('Informe uma nota de 0 a 10.')).toBeInTheDocument();

        fireEvent.change(input, { target: { value: 'abc' } });
        expect(onChange).toHaveBeenLastCalledWith(undefined);
        expect(screen.getByText('Informe uma nota de 0 a 10.')).toBeInTheDocument();
    });

    it('dispara onBlur e respeita prop disabled', async () => {
        const user = userEvent.setup();
        const onBlur = vi.fn();

        const { rerender } = render(
            <CampoNota
                nome="Relatório"
                nota={9}
                peso={100}
                disabled={false}
                onChange={vi.fn()}
                onBlur={onBlur}
            />,
        );

        const input = screen.getByLabelText('Nota de Relatório');
        await user.click(input);
        await user.tab();
        expect(onBlur).toHaveBeenCalledTimes(1);

        rerender(
            <CampoNota
                nome="Relatório"
                nota={9}
                peso={100}
                disabled
                onChange={vi.fn()}
                onBlur={onBlur}
            />,
        );
        expect(screen.getByLabelText('Nota de Relatório')).toBeDisabled();
    });
});
