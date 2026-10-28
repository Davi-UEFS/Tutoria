import { Alert, Stack } from '@mui/material';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import { useNavigate } from 'react-router-dom';
import TutorForm from '../components/TutorForm';
import type { TutorFormData } from '../components/TutorForm';
import { useState } from 'react';
import { cadastrarTutor } from '../../../shared/services/tutorService';

export default function TutorCreatePage() {
    const navigate = useNavigate();

    const [enviando, setEnviando] = useState<boolean>(false);
    const [erro, setErro] = useState<string | null>(null);

    const handleSave = async (data: TutorFormData) => {
        try {
            setEnviando(true);
            setErro(null);

            await cadastrarTutor(data);
            navigate('/admin/tutores');
        } catch (err: unknown) {
            if (err instanceof Error) {
                setErro(err.message);
            } else {
                setErro("Ocorreu um erro ao cadastrar o tutor.");
            }
        } finally {
            setEnviando(false);
        }
    };

    return (
        <Stack spacing={3}>
            <AppScreenHeader
                title="Cadastrar usuário de tutor"
                onBack={() => navigate('/admin/tutores')}
                sx={{
                    py: 0,
                    ml: 0,
                    backgroundColor: 'transparent',
                    '& .MuiTypography-root': {
                        fontSize: { xs: 20, sm: 24 },
                        lineHeight: 1.2,
                    },
                }}
            />

            {/* 1. Se houver erro, exibe o alerta acima do formulário */}
            {erro && (
                <Alert severity="error">
                    {erro}
                </Alert>
            )}

            <TutorForm
                onSubmit={handleSave}
                isSubmitting={enviando}
            />
        </Stack>
    );
}