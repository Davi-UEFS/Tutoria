import { Alert, CircularProgress, Stack, Typography, Box, IconButton } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate, useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import ModeloForm, { type ModeloFormData } from '../components/ModeloForm';
import { buscarModeloPorId, atualizarModelo } from '../../../shared/services/modeloService';

export default function ModeloEditPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [modelo, setModelo] = useState<ModeloFormData | null>(null);
    const [carregando, setCarregando] = useState<boolean>(true);
    const [enviando, setEnviando] = useState<boolean>(false);
    const [erro, setErro] = useState<string | null>(null);

    useEffect(() => {
        const carregarModelo = async () => {
            if (!id) {
                setErro('Identificador do modelo não fornecido.');
                setCarregando(false);
                return;
            }

            try {
                setCarregando(true);
                setErro(null);
                const dados = await buscarModeloPorId(id);
                setModelo({
                    nome: dados.nome,
                    codigoDisciplina: dados.codigoDisciplina,
                    criterios: dados.criterios ?? []
                });
            } catch (err: unknown) {
                if (err instanceof Error) {
                    setErro(err.message);
                } else {
                    setErro('Ocorreu um erro ao carregar as informações do modelo.');
                }
            } finally {
                setCarregando(false);
            }
        };

        carregarModelo();
    }, [id]);

    const handleUpdate = async (data: ModeloFormData) => {
        if (!id) return;

        try {
            setEnviando(true);
            setErro(null);

            await atualizarModelo(id, data);
            navigate('/admin/modelos');
        } catch (err: unknown) {
            if (err instanceof Error) {
                setErro(err.message);
            } else {
                setErro('Ocorreu um erro ao salvar as alterações do modelo.');
            }
        } finally {
            setEnviando(false);
        }
    };

    if (carregando) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 8 }}>
                <CircularProgress />
            </Box>
        );
    }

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
                    Editar modelo estrutural
                </Typography>
            </Stack>

            {erro && (
                <Alert severity="error">
                    {erro}
                </Alert>
            )}

            {modelo && (
                <ModeloForm
                    initialData={modelo}
                    onSubmit={handleUpdate}
                    isSubmitting={enviando}
                    submitButtonLabel="Salvar alterações"
                />
            )}
        </Stack>
    );
}
