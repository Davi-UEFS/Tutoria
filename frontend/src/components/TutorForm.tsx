import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {Stack, TextField, Button} from '@mui/material';

// interface dos dados que o form vai enviar
export interface TutorFormData {
    matricula: string;
    nome: string;
    email: string;
}

// prop que o componente espera receber do pai
interface TutorFormProps{
    onSubmit: (data: TutorFormData) => void;
}

export default function TutorForm({onSubmit}: TutorFormProps){
    // Estado único com objeto
    const [form, setForm] = useState<TutorFormData>({
        matricula: '',
        nome: '',
        email: '',
    });

    //Função genérica de mudança
    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target;
        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Função que dispara quando o formulário é enviado
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit(form); // Envia os dados atuais do estado para quem chamou o TutorForm
    };

    return(
            <Stack component="form" onSubmit={handleSubmit}  spacing={2}>
                <TextField
                    name="matricula"
                    label="Matrícula"
                    value={form.matricula}
                    onChange={handleChange}
                    fullWidth
                    required
                />

                <TextField
                    name="nome"
                    label="Nome completo"
                    value={form.nome}
                    onChange={handleChange}
                    fullWidth
                    required
                />

                <TextField
                    name="email"
                    type="email"
                    label="E-mail"
                    value={form.email}
                    onChange={handleChange}
                    fullWidth
                    required
                />

                <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                >
                    Salvar e continuar
                </Button>

            </Stack>
    );
}