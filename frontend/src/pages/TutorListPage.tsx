import {Typography, Button, Stack, TextField, InputAdornment, Tab, Tabs, CircularProgress, Alert} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import {useNavigate} from 'react-router-dom';
import {useState, useEffect} from "react";
import TutorCardComponent from '../components/TutorCardComponent';
import {listarTutores, type Tutor} from '../services/tutorService';



export default function TutorListPage() {
    const navigate = useNavigate();

// Estados do componente
    const [tutores, setTutores] = useState<Tutor[]>([]);
    const [carregando, setCarregando] = useState<boolean>(true);
    const [erro, setErro] = useState<string | null>(null);

    useEffect(() => {
        async function buscarTutores() {
            try {
                setCarregando(true);
                setErro(null);
                const pagina = await listarTutores();
                setTutores(pagina.content);
            } catch (err: unknown) {
                if (err instanceof Error) {
                    setErro(err.message);
                } else {
                    setErro("Ocorreu um erro inesperado ao carregar os tutores.");
                }
            } finally {
                setCarregando(false);
            }
        }
        void buscarTutores();
    }, []);

    const handleDelete = (id: string) => {
        console.log(`Solicitada exclusão do tutor com ID: ${id}`);
    };

    return (

            <Stack spacing={3}>
                <Stack spacing={0.5}>
                    <Typography variant="overline" color="primary" sx={{ fontWeight: "bold" }}>
                        ADMINISTRADOR
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: "bold", color: "common.black" }}>
                        Bom dia!
                        {/*TODO: usar nome do usuário autenticado*/}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "grey.600" }}>
                        Acompanhe a estrutura acadêmica e mantenha os modelos de avaliação claros e consistentes.
                    </Typography>
                </Stack>
                {/* TODO: cards de estatística (Turmas, Modelos — fora de escopo) */}

                {/* Navegação entre abas */}
                <Tabs value={0} indicatorColor="primary" textColor="primary">
                    <Tab label="Gerir tutores" value={0} />
                    <Tab label="Modelos" value={1} disabled />
                </Tabs>

                <Button
                    fullWidth
                    variant={"contained"}
                    color={"primary"}
                    startIcon={<AddIcon />}
                    onClick={() => navigate("/admin/tutores/novo")}
                >
                    Cadastrar novo tutor
                </Button>

                {/* Campo de Pesquisa */}
                <TextField
                    fullWidth
                    size="small"
                    placeholder="Pesquisar tutor..."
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

                {/* RENDERIZAÇÃO CONDICIONAL DA LISTA */}
                {carregando ? (
                    <CircularProgress />
                ) : erro ? (
                    <Alert severity="error">{erro}</Alert>
                ) : tutores.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 2 }}>
                        Nenhum tutor encontrado.
                    </Typography>
                ) : (
                    <Stack spacing={2}>
                        {tutores.map((tutor) => (
                            <TutorCardComponent
                                key={tutor.id}
                                tutor={tutor}
                                onDelete={handleDelete}
                            />
                        ))}
                    </Stack>
                )}
            </Stack>
    );
}