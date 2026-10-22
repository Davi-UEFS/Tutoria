import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import TutorForm from './TutorForm.tsx';

describe('TutorForm Component', () => {
    it('deve exibir mensagens de erro ao submeter o formulário vazio', async () => {
        const handleSubmit = vi.fn();
        render(<TutorForm onSubmit={handleSubmit} />);

        const button = screen.getByRole('button', { name: /salvar e continuar/i });
        await userEvent.click(button);

        // Valida se as mensagens de erro do validate() aparecem na tela
        expect(await screen.findByText('A matrícula é obrigatória.')).toBeInTheDocument();
        expect(screen.getByText('O nome é obrigatório.')).toBeInTheDocument();
        expect(screen.getByText('O e-mail é obrigatório.')).toBeInTheDocument();
        expect(handleSubmit).not.toHaveBeenCalled();
    });

    it('deve aceitar e-mail de qualquer domínio', async () => {
        const handleSubmit = vi.fn();
        render(<TutorForm onSubmit={handleSubmit} />);

        await userEvent.type(screen.getByPlaceholderText('00000000'), '12345678');
        await userEvent.type(screen.getByPlaceholderText('Antonio Santos'), 'Maria Silva');
        await userEvent.type(screen.getByPlaceholderText('docente@uefs.br'), 'maria@gmail.com');

        await userEvent.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit).toHaveBeenCalledWith({
            matricula: '12345678',
            nome: 'Maria Silva',
            email: 'maria@gmail.com',
        });
    });

    it('deve chamar onSubmit com os dados preenchidos corretamente', async () => {
        const handleSubmit = vi.fn();
        render(<TutorForm onSubmit={handleSubmit} />);

        // Preenche os campos do formulário
        await userEvent.type(screen.getByPlaceholderText('00000000'), '202610123');
        await userEvent.type(screen.getByPlaceholderText('Antonio Santos'), 'Professor Tutor');
        await userEvent.type(screen.getByPlaceholderText('docente@uefs.br'), 'tutor@uefs.br');

        await userEvent.click(screen.getByRole('button', { name: /salvar e continuar/i }));

        expect(handleSubmit).toHaveBeenCalledTimes(1);
        expect(handleSubmit).toHaveBeenCalledWith({
            matricula: '202610123',
            nome: 'Professor Tutor',
            email: 'tutor@uefs.br',
        });
    });

    it('deve desabilitar os campos e o botão quando isSubmitting for true', () => {
        render(<TutorForm onSubmit={vi.fn()} isSubmitting={true} />);

        expect(screen.getByPlaceholderText('00000000')).toBeDisabled();
        expect(screen.getByPlaceholderText('Antonio Santos')).toBeDisabled();
        expect(screen.getByPlaceholderText('docente@uefs.br')).toBeDisabled();

        const button = screen.getByRole('button', { name: /salvando/i });
        expect(button).toBeDisabled();
    });
});