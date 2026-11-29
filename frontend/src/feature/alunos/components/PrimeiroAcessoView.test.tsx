import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PrimeiroAcessoView from './PrimeiroAcessoView';

describe('PrimeiroAcessoView', () => {
    it('exibe saudação personalizada, instrução e permite entrar em sala pelo código', async () => {
        const user = userEvent.setup();
        const onEntrarCodigo = vi.fn();

        render(<PrimeiroAcessoView nomeAluno="Fernanda Alves" onEntrarCodigo={onEntrarCodigo} />);

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Boas-vindas, Fernanda!');
        expect(screen.getByAltText('Mascote Tutoria no notebook')).toBeInTheDocument();

        await user.type(screen.getByPlaceholderText('Ex: AFF36B'), 'TURMA1');
        await user.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(onEntrarCodigo).toHaveBeenCalledWith('TURMA1');
    });
});
