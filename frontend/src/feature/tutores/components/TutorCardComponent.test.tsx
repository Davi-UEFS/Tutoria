import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../../../mocks/server';
import { API_BASE_URL } from '../../../shared/services/api';
import type { Tutor } from '../../../shared/services/tutorService';
import TutorCardComponent from './TutorCardComponent';

const tutorBase: Tutor = {
    id: 't1',
    nome: 'Ana Paula Souza',
    email: 'ana@uefs.br',
    matricula: '12345',
    ativo: true,
};

describe('TutorCardComponent', () => {
    it('exibe iniciais do primeiro e último nome (ou duas letras para nome único) e dispara onDelete', async () => {
        const user = userEvent.setup();
        const onDelete = vi.fn();

        const { rerender } = render(
            <TutorCardComponent tutor={tutorBase} onDelete={onDelete} onUpdated={vi.fn()} />,
        );

        expect(screen.getByText('AS')).toBeInTheDocument();
        expect(screen.getByText('Ana Paula Souza')).toBeInTheDocument();
        expect(screen.getByText('ana@uefs.br')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Excluir Ana Paula Souza' }));
        expect(onDelete).toHaveBeenCalledWith(tutorBase);

        rerender(
            <TutorCardComponent
                tutor={{ ...tutorBase, nome: 'Carlos' }}
                onDelete={onDelete}
                onUpdated={vi.fn()}
            />,
        );
        expect(screen.getByText('CA')).toBeInTheDocument();
    });

    it('valida campos obrigatórios e salva edição via API chamando onUpdated', async () => {
        server.use(
            http.put(`${API_BASE_URL}/api/usuarios/t1`, () => new HttpResponse(null, { status: 204 })),
        );

        const user = userEvent.setup();
        const onUpdated = vi.fn();

        render(<TutorCardComponent tutor={tutorBase} onDelete={vi.fn()} onUpdated={onUpdated} />);

        await user.click(screen.getByRole('button', { name: 'Editar' }));

        const campoEmail = screen.getByLabelText('E-mail');
        await user.clear(campoEmail);
        await user.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(screen.getByText('Preencha e-mail e matrícula.')).toBeInTheDocument();
        expect(onUpdated).not.toHaveBeenCalled();

        await user.type(campoEmail, 'novo@uefs.br');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));

        await waitFor(() => {
            expect(onUpdated).toHaveBeenCalledWith({
                ...tutorBase,
                email: 'novo@uefs.br',
            });
        });
    });

    it('exibe mensagem de erro no modal quando a API rejeita a atualização', async () => {
        server.use(
            http.put(`${API_BASE_URL}/api/usuarios/t1`, () =>
                HttpResponse.json({ erro: 'E-mail já utilizado.' }, { status: 409 }),
            ),
        );

        const user = userEvent.setup();
        render(<TutorCardComponent tutor={tutorBase} onDelete={vi.fn()} onUpdated={vi.fn()} />);

        await user.click(screen.getByRole('button', { name: 'Editar' }));
        await user.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText('E-mail já utilizado.')).toBeInTheDocument();
    });
});
