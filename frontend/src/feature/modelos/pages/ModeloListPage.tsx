import {
    Typography,
    Button,
    Stack,
    TextField,
    InputAdornment,
    Tab,
    Tabs,
    Card,
    CardContent,
    CircularProgress,
    Alert
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { listarModelos, type Modelo } from '../services/modeloService';
import { ModeloCardComponent } from '../components/ModeloCardComponent';

export default function ModeloListPage() {
    const navigate = useNavigate();

    // Estados da listagem
    const [modelos, setModelos] = useState<Modelo[]>([]);
    const [termoPesquisa, setTermoPesquisa] = useState<string>('');
    const [carregando, setCarregando] = useState<boolean>(true);
    const [erro, setErro] = useState<string | null>(null);

    // Carregamento dos dados via endpoint paginado
    useEffect(() => {
        async function carregar() {
            try {
                setCarregando(true);
                setErro(null);
                const pagina = await listarModelos();
                setModelos(pagina.content || []);
            } catch (err: unknown) {
                if (err instanceof Error) {
                    setErro(err.message);
                } else {
                    setErro('Ocorreu um erro inesperado ao carregar os modelos.');
                }
            } finally {
                setCarregando(false);
            }
        }
        void carregar();
    }, []);

    // Filtro no front-end por código ou nome
    const modelosFiltrados = modelos.filter((item) =>
        item.nome?.toLowerCase().includes(termoPesquisa.toLowerCase()) ||
        item.codigoDisciplina?.toLowerCase().includes(termoPesquisa.toLowerCase())
    );

    return (
        <Stack spacing={3}>
            {/* Cabeçalho */}
            <Stack spacing={0.5}>
                <Typography variant="overline" color="primary" sx={{ fontWeight: 'bold' }}>
                    ADMINISTRADOR
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'common.black' }}>
                    Bom dia!
                </Typography>
                <Typography variant="body2" sx={{ color: 'grey.600' }}>
                    Acompanhe a estrutura acadêmica e mantenha os modelos de avaliação claros e consistentes.
                </Typography>
            </Stack>

            {/* Abas */}
            <Tabs value={1} indicatorColor="primary" textColor="primary">
                <Tab
                    label="Gerir tutores"
                    value={0}
                    onClick={() => navigate('/admin/tutores')}
                />
                <Tab label="Modelos" value={1} />
            </Tabs>

            {/* Botão para cadastrar novo modelo */}
            <Button
                fullWidth
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                onClick={() => navigate('/admin/modelos/novo')}
            >
                Cadastrar novo modelo
            </Button>

            {/* Campo de pesquisa de modelos */}
            <TextField
                fullWidth
                size="small"
                placeholder="Pesquisar modelo..."
                value={termoPesquisa}
                onChange={(e) => setTermoPesquisa(e.target.value)}
                slotProps={{
                    input: {
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon color="action" />
                            </InputAdornment>
                        ),
                    },
                }}
            />

            <Typography
                component="h2"
                sx={{ color: '#005FCC', fontWeight: 800, fontSize: 30 }}
            >
                Modelos
            </Typography>

            {/* Renderização condicional dos estados */}
            {carregando ? (
                <Stack sx={{ alignItems: 'center', py: 4 }}>
                    <CircularProgress />
                </Stack>
            ) : erro ? (
                <Alert severity="error">{erro}</Alert>
            ) : modelosFiltrados.length === 0 ? (
                <Typography variant="body2" color="textSecondary" align="center" sx={{ py: 2 }}>
                    Nenhum modelo encontrado.
                </Typography>
            ) : (
                <Stack
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: 'minmax(0, 1fr)',
                            md: 'repeat(3, minmax(0, 1fr))',
                        },
                        gap: 2,
                        alignItems: 'stretch',
                    }}
                >
                    {modelosFiltrados.map((modelo) => (
                        <ModeloCardComponent
                            key={modelo.id}
                            modelo={modelo}
                            onDeleted={(id) => {
                                setModelos((atuais) =>
                                    atuais.filter((item) => item.id !== id),
                                );
                            }}
                        />
                    ))}
                </Stack>
            )}
        </Stack>
    );
}
