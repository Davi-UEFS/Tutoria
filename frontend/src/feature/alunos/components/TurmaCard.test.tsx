import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Turma } from '../types';
import TurmaCard from './TurmaCard';

const turmaAtiva: Turma = {
    id: 't1',
    nome: 'Engenharia de Software',
    tutor: 'Prof. Davi',
    problemaAtual: 'Problema 1',
    status: 'ativo',
};

describe('TurmaCard', () => {
    it('renderiza informações da turma ativa e chama onVerSala ao clicar no botão', async () => {
        const user = userEvent.setup();
        const onVerSala = vi.fn();

        render(<TurmaCard turma={turmaAtiva} onVerSala={onVerSala} />);

        expect(screen.getByRole('heading', { name: 'Engenharia de Software' })).toBeInTheDocument();
        expect(screen.getByText('Prof. Davi')).toBeInTheDocument();
        expect(screen.getByText('Problema 1')).toBeInTheDocument();
        expect(screen.getByText('Ativo')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Ver sala' }));
        expect(onVerSala).toHaveBeenCalledWith(turmaAtiva);
    });

    it('exibe selo "Finalizado" quando o status da turma é finalizado', () => {
        render(<TurmaCard turma={{ ...turmaAtiva, status: 'finalizado' }} />);

        expect(screen.getByText('Finalizado')).toBeInTheDocument();
    });
});
