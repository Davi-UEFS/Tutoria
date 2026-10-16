import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { SessaoAlunoCard } from './SessaoAlunoCard'; // Ajuste o caminho

describe('SessaoAlunoCard Component', () => {
    it('deve renderizar o nome do aluno corretamente', () => {
        const mockAluno = {
            id: '1',
            nome: 'Davi Silva',
            fotoUrl: 'http://exemplo.com/foto.png'
        };

        render(<SessaoAlunoCard aluno={mockAluno} />);

        expect(screen.getByText('Davi Silva')).toBeInTheDocument();
        const avatar = screen.getByAltText('Foto de Davi Silva');
        expect(avatar).toBeInTheDocument();
        expect(avatar).toHaveAttribute('src', 'http://exemplo.com/foto.png');
    });

    it('deve renderizar sem falhas quando a fotoUrl não for fornecida', () => {
        const mockAluno = { id: '2', nome: 'Guilherme' };
        render(<SessaoAlunoCard aluno={mockAluno} />);
        
        expect(screen.getByText('Guilherme')).toBeInTheDocument();
        expect(screen.getByAltText('Foto de Guilherme')).not.toHaveAttribute('src');
    });
});