import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SaudacaoUsuario from './SaudacaoUsuario';

describe('SaudacaoUsuario', () => {
    it('exibe apenas o primeiro nome do usuário', () => {
        render(<SaudacaoUsuario nome="  Mariana Oliveira Santos  " />);

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            'Boas-vindas, Mariana!',
        );
    });

    it('usa "João" como fallback quando nome é omitido ou apenas espaços', () => {
        const { rerender } = render(<SaudacaoUsuario />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Boas-vindas, João!');

        rerender(<SaudacaoUsuario nome="   " />);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Boas-vindas, João!');
    });
});
