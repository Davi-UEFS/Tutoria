import {
    Typography,
    Button,
    Stack,
    TextField,
    InputAdornment,
    Tab,
    Tabs,
    CircularProgress,
    Alert,
    Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import TutorCardComponent from '../components/TutorCardComponent';
import { excluirTutor, listarTutores, type Tutor } from '../../../shared/services/tutorService.ts';
import PaginationComponent from '../../../shared/components/PaginationComponent';



export default function TutorListPage() {
    const navigate = useNavigate();

    // Estados da lista
    const [tutores, setTutores] = useState<Tutor[]>([]);
    const [carregando, setCarregando] = useState<boolean>(true);
    const [erro, setErro] = useState<string | null>(null);
    const [pesquisa, setPesquisa] = useState<string>('');
    const [pesquisaDebounced, setPesquisaDebounced] = useState<string>('')

    // Estados do Dialog de Exclusão
    const [tutorExclusao, setTutorExclusao] = useState<Tutor | null>(null);
    const [excluindo, setExcluindo] = useState<boolean>(false);
    const [erroExclusao, setErroExclusao] = useState<string | null>(null);

    // Estados da paginação
    const [paginaAtual, setPaginaAtual] = useState<number>(0);
    const [tamanhoPagina] = useState<number>(8);
    const [totalPaginas, setTotalPaginas] = useState<number>(0);

    useEffect(() => {
        async function buscarTutores() {
            try {
                setCarregando(true);
                setErro(null);
                const pagina = await listarTutores(pesquisaDebounced, paginaAtual, tamanhoPagina);
                setTutores(pagina.content);
                setTotalPaginas(pagina.totalPages);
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
    }, [pesquisaDebounced, paginaAtual, tamanhoPagina]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setPesquisaDebounced(pesquisa);
        }, 500);

        return () => {
            clearTimeout(timer);
        };
    }, [pesquisa]);

    useEffect(() => {
        setPaginaAtual(0);
    }, [pesquisaDebounced]);

    const handleDelete = (tutor: Tutor) => {
        setTutorExclusao(tutor);
        setErroExclusao(null);
    };

    const handleCloseDialog = () => {
        if (!excluindo) {
            setTutorExclusao(null);
            setErroExclusao(null);
        }
    };

    const handleConfirmDelete = async () => {
        if (!tutorExclusao) return;

        try {
            setExcluindo(true);
            setErroExclusao(null);

            await excluirTutor(tutorExclusao.id);

            if (paginaAtual > 0 && tutores.length === 1) {
                setPaginaAtual((pagina) => pagina - 1);
            } else {
                const pagina = await listarTutores(
                    pesquisaDebounced,
                    paginaAtual,
                    tamanhoPagina,
                );

                setTutores(pagina.content);
                setTotalPaginas(pagina.totalPages);
            }
            setTutorExclusao(null);
        } catch (err: unknown) {
            if (err instanceof Error) {
                setErroExclusao(err.message);
            } else {
                setErroExclusao("Erro ao excluir o tutor.");
            }
        } finally {
            setExcluindo(false);
        }
    };


    return (

        <Stack spacing={3}>
            <Stack spacing={0.5}>
                <Typography variant="overline" color="primary" sx={{ fontWeight: "bold" }}>
                    ADMINISTRADOR
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: "bold", color: "var(--tutoria-texto, #000)" }}>
                    Bom dia!
                    {/*TODO: usar nome do usuário autenticado*/}
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    Acompanhe a estrutura acadêmica e mantenha os modelos de avaliação claros e consistentes.
                </Typography>
            </Stack>
            {/* TODO: cards de estatística (Turmas, Modelos — fora de escopo) */}

            {/* Navegação entre abas */}
            <Tabs value={0} indicatorColor="primary" textColor="primary">
                <Tab label="Gerir tutores" value={0} />
                <Tab
                    label="Modelos"
                    value={1}
                    onClick={() => navigate('/admin/modelos')}
                />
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
                value={pesquisa}
                onChange={(e) => setPesquisa(e.target.value)}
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
                sx={{ color: 'var(--tutoria-link, #005FCC)', fontWeight: 800, fontSize: 30 }}
            >
                Professores
            </Typography>

            {/* RENDERIZAÇÃO CONDICIONAL DA LISTA */}
            {carregando ? (
                <CircularProgress />
            ) : erro ? (
                <Alert severity="error">{erro}</Alert>
            ) : tutores.length === 0 ? (
                <Typography variant="body2" color="textSecondary" align="center" sx={{ py: 2 }}>
                    Nenhum tutor encontrado.
                </Typography>
            ) : (
                <Stack
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: 'minmax(0, 1fr)',
                            md: 'repeat(4, minmax(0, 1fr))',
                        },
                        gap: 2,
                        alignItems: 'stretch',
                    }}
                >
                    {tutores.map((tutor) => (
                        <TutorCardComponent
                            key={tutor.id}
                            tutor={tutor}
                            onDelete={handleDelete}
                            onUpdated={(atualizado) => {
                                setTutores((atuais) =>
                                    atuais.map((item) =>
                                        item.id === atualizado.id ? atualizado : item,
                                    ),
                                );
                            }}
                        />
                    ))}
                </Stack>
            )}

            <PaginationComponent
                paginaAtual={paginaAtual}
                totalPaginas={totalPaginas}
                onChange={setPaginaAtual}
            />

            {/* DIALOG DE CONFIRMAÇÃO DE EXCLUSÃO */}
            <Dialog
                open={Boolean(tutorExclusao)}
                onClose={handleCloseDialog}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle sx={{ fontWeight: 'bold' }}>
                    Confirmar exclusão
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={2}>
                        {erroExclusao && <Alert severity="error">{erroExclusao}</Alert>}
                        <DialogContentText>
                            Tem certeza que deseja excluir <strong>{tutorExclusao?.nome}</strong>? Esta ação não poderá ser desfeita.
                        </DialogContentText>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={handleCloseDialog}
                        disabled={excluindo}
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleConfirmDelete}
                        color="error"
                        variant="contained"
                        disabled={excluindo}
                    >
                        {excluindo ? 'Excluindo...' : 'Excluir'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
}