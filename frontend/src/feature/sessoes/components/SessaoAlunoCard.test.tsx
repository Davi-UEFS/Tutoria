import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { SessaoAlunoCard } from './SessaoAlunoCard';

describe('SessaoAlunoCard', () => {
    it('renderiza o nome e a foto do aluno corretamente', () => {
        const mockAluno = {
            id: '123',
            nome: 'Maria da Silva',
            fotoUrl: 'https://exemplo.com/foto.jpg'
        };

        render(<SessaoAlunoCard aluno={mockAluno} />);

        expect(screen.getByText('Maria da Silva')).toBeInTheDocument();
        
        const avatar = screen.getByAltText('Foto de Maria da Silva');
        expect(avatar).toBeInTheDocument();
        expect(avatar).toHaveAttribute('src', 'https://exemplo.com/foto.jpg');
    });
});