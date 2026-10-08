import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {Stack, TextField, Button, Typography} from '@mui/material';

// interface dos dados que o form vai enviar
export interface TutorFormData {
    matricula: string;
    nome: string;
    email: string;
}

// prop que o componente espera receber do pai
interface TutorFormProps{
    onSubmit: (data: TutorFormData) => void;
    isSubmitting?: boolean;
}

export default function TutorForm({onSubmit, isSubmitting = false}: TutorFormProps){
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

        // Limpa o erro do campo que está sendo editado
        if (errors[name as keyof typeof errors]) {
            setErrors((prev) => ({ ...prev, [name]: '' }));
        }
    };

    const placeholderStyle = {
        htmlInput: {
            sx: {
                '&::placeholder': {
                    color: 'grey.400',
                    opacity: 1,
                },
            },
        },
    }

    const [errors, setErrors] = useState({
        matricula: '',
        nome: '',
        email: '',
    });

    const validate = (): boolean => {
        const newErrors = { matricula: '', nome: '', email: '' };
        let isValid = true;

        // Validação da Matrícula
        if (!form.matricula.trim()) {
            newErrors.matricula = 'A matrícula é obrigatória.';
            isValid = false;
        }

        // Validação do Nome
        if (!form.nome.trim()) {
            newErrors.nome = 'O nome é obrigatório.';
            isValid = false;
        }

        // Validação do E-mail
        if (!form.email.trim()) {
            newErrors.email = 'O e-mail é obrigatório.';
            isValid = false;
        } else if (!form.email.includes('@')) {
            newErrors.email = 'Insira um e-mail válido.';
            isValid = false;
        } else if (!form.email.endsWith('@uefs.br')) {
            newErrors.email = 'O e-mail deve ser institucional (@uefs.br).';
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    // Função que dispara quando o formulário é enviado
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (validate()) {
            onSubmit(form); // Envia os dados atuais do estado para quem chamou o TutorForm
        }
    };



    return(
            <Stack component="form" onSubmit={handleSubmit}  spacing={2}>
                <Stack spacing={0.5}>
                    <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'grey.700' }}>
                        MATRÍCULA
                    </Typography>
                    <TextField
                        name="matricula"
                        placeholder="00000000"
                        value={form.matricula}
                        onChange={handleChange}
                        fullWidth
                        disabled={isSubmitting}
                        error={Boolean(errors.matricula)}
                        helperText={errors.matricula}
                        slotProps={placeholderStyle}
                    />
                </Stack>

                <Stack spacing={0.5}>
                    <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'grey.700' }}>
                        NOME
                    </Typography>
                    <TextField
                        name="nome"
                        placeholder="Antonio Santos"
                        value={form.nome}
                        onChange={handleChange}
                        fullWidth
                        disabled={isSubmitting}
                        error={Boolean(errors.nome)}
                        helperText={errors.nome}
                        slotProps={placeholderStyle}
                    />
                </Stack>

                <Stack spacing={0.5}>
                    <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'grey.700' }}>
                        EMAIL INSTITUCIONAL
                    </Typography>
                    <TextField
                        name="email"
                        type="email"
                        placeholder="docente@uefs.br"
                        value={form.email}
                        onChange={handleChange}
                        fullWidth
                        disabled={isSubmitting}
                        error={Boolean(errors.email)}
                        helperText={errors.email}
                        slotProps={placeholderStyle}
                    />
                </Stack>

                <Typography variant="body2" color="textSecondary">
                    Uma senha temporária será gerada para esta conta.
                </Typography>


                <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? 'Salvando...' : 'Salvar e continuar'}
                </Button>

            </Stack>
    );
}