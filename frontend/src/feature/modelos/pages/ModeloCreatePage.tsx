import { Alert, Stack, Typography, IconButton } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import ModeloForm, { type ModeloFormData } from '../components/ModeloForm';
import { cadastrarModelo } from '../../../shared/services/modeloService';

export default function ModeloCreatePage() {
    const navigate = useNavigate();

    const [enviando, setEnviando] = useState<boolean>(false);
    const [erro, setErro] = useState<string | null>(null);

    const handleSave = async (data: ModeloFormData) => {
        try {
            setEnviando(true);
            setErro(null);

            await cadastrarModelo(data);
            navigate('/admin/modelos');
        } catch (err: unknown) {
            if (err instanceof Error) {
                setErro(err.message);
            } else {
                setErro('Ocorreu um erro ao cadastrar o modelo estrutural.');
            }
        } finally {
            setEnviando(false);
        }
    };

    return (
        <Stack spacing={3}>
            {/* Cabeçalho alinhado ao centro vertical exato */}
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <IconButton
                    onClick={() => navigate('/admin/modelos')}
                    color="primary"
                    aria-label="voltar para modelos"
                    sx={{ p: 0.5 }}
                >
                    <ArrowBackIcon fontSize="medium" />
                </IconButton>
                <Typography
                    variant="h5"
                    color="primary"
                    sx={{
                        fontWeight: 'bold',
                        lineHeight: 1,
                        display: 'flex',
                        alignItems: 'center'
                    }}
                >
                    Cadastrar modelo estrutural
                </Typography>
            </Stack>

            {erro && (
                <Alert severity="error">
                    {erro}
                </Alert>
            )}

            <ModeloForm
                onSubmit={handleSave}
                isSubmitting={enviando}
                submitButtonLabel="Cadastrar e continuar"
            />
        </Stack>
    );
}
