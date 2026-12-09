import { useState, useMemo, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';

import {
    Box,
    Container,
    Typography,
    Fab,
    Grid,
    Stack,
    Snackbar,
    Alert,
    CircularProgress,
    Button,
} from '@mui/material';

import AddRoundedIcon from '@mui/icons-material/AddRounded';

import type { SidebarTab } from '../../../shared/components/AppSidebar';

import SaudacaoUsuario from '../components/SaudacaoUsuario';
import TurmaCard from '../components/TurmaCard';
import EntrarSalaModal from '../components/EntrarSalaModal';
import NotificacaoCard from '../components/NotificacaoCard';
import PrimeiroAcessoView from '../components/PrimeiroAcessoView';

import type { Turma, Notificacao } from '../types';
import { useEntrarEmTurma } from '../../../shared/hooks/create/useEntrarEmTurma';
import { useMinhasTurmasAluno } from '../../../shared/hooks/query/useMinhasTurmasAluno';
import { mapearInscricaoParaTurma } from '../../../shared/services/mapearInscricaoParaTurma';
import { useNotificacoesAluno } from '../hooks/useNotificacoesAluno';
import { useMarcarNotificacaoVisualizada } from '../hooks/useMarcarNotificacaoVisualizada';
import { useMarcarTodasNotificacoesVisualizadas } from '../hooks/useMarcarTodasNotificacoesVisualizadas';


function obterMensagemErro(erro: unknown): string {
    if (
        typeof erro === 'object' &&
        erro !== null &&
        'response' in erro
    ) {
        const response = erro.response;

        if (
            typeof response === 'object' &&
            response !== null &&
            'data' in response
        ) {
            const data = response.data;

            if (
                typeof data === 'object' &&
                data !== null &&
                'message' in data &&
                typeof data.message === 'string'
            ) {
                return data.message;
            }

            if (
                typeof data === 'object' &&
                data !== null &&
                'mensagem' in data &&
                typeof data.mensagem === 'string'
            ) {
                return data.mensagem;
            }
            if (
                typeof data === 'object' &&
                data !== null &&
                'erro' in data &&
                typeof (data as { erro?: unknown }).erro === 'string'
            ) {
                return (data as { erro: string }).erro;
            }
        }
    }

    return 'Não foi possível concluir a operação. Tente novamente.';
}

export default function HomeAlunoPage() {
    const { codigo } = useParams<{ codigo: string }>()
    const location = useLocation();
    const navigate = useNavigate();

    const [modalEntrarOpen, setModalEntrarOpen] = useState(false);

    const entrarEmTurma = useEntrarEmTurma();

    const activeTab: SidebarTab =
        location.pathname === '/aluno/desempenho'
            ? 'desempenho'
            : location.pathname === '/aluno/notificacoes'
                ? 'notificacoes'
                : 'turmas';

    const {
        data: notificacoes = [],
        isLoading: carregandoNotificacoes,
        error: erroNotificacoes,
    } = useNotificacoesAluno(activeTab === 'notificacoes');
    const marcarNotificacaoVisualizada = useMarcarNotificacaoVisualizada();
    const marcarTodasNotificacoesVisualizadas = useMarcarTodasNotificacoesVisualizadas();
    const temNotificacoesNaoVisualizadas = notificacoes.some(
        (notificacao) => notificacao.visualizada !== true,
    );

    const [snackbar, setSnackbar] = useState<{
        open: boolean;
        message: string;
        severity: 'success' | 'info' | 'error';
    }>({
        open: false,
        message: '',
        severity: 'success',
    });

    // Dados do usuário autenticado armazenados no localStorage
    const usuarioLogado = useMemo(() => {
        try {
            const rawUser = localStorage.getItem('@user');

            if (rawUser) {
                const parsed = JSON.parse(rawUser);

                return {
                    id: parsed.id || '',
                    nome: parsed.nome || 'João Silva',
                    role:
                        parsed.tipo === 'TUTOR'
                            ? 'Tutor'
                            : 'Estudante',
                    fotoPerfilUrl:
                        parsed.fotoPerfilUrl || undefined,
                };
            }
        } catch {
            // Usa os valores padrão se os dados estiverem inválidos.
        }

        return {
            id: '',
            nome: 'João Silva',
            role: 'Estudante',
            fotoPerfilUrl: undefined,
        };
    }, []);

    const {
        data: inscricoes,
        isLoading,
        isFetching,
        error: erroTurmas,
    } = useMinhasTurmasAluno(true);

    const carregando = isLoading || (isFetching && !inscricoes);

    const turmas = useMemo(() => {
        if (!inscricoes) return [];
        return inscricoes.map(mapearInscricaoParaTurma);
    }, [inscricoes]);

    const erroCarregamento = erroTurmas ? obterMensagemErro(erroTurmas) : null;

    const primeiroNome =
        usuarioLogado.nome.trim().split(' ')[0] || 'João';

    const mostrarSnackbar = (
        message: string,
        severity: 'success' | 'info' | 'error',
    ) => {
        setSnackbar({
            open: true,
            message,
            severity,
        });
    };

    useEffect(() => {
        const params = new URLSearchParams(location.search);

        if (params.get('adicionar') === '1') {
            setModalEntrarOpen(true);
            params.delete('adicionar');

            const search = params.toString();

            navigate(
                {
                    pathname: location.pathname,
                    search: search ? `?${search}` : '',
                },
                { replace: true },
            );
        }
    }, [location.pathname, location.search, navigate]);

    useEffect(() => {
        if (codigo) {
            setModalEntrarOpen(true);
        }
    }, [codigo]);

    // Entrada real em uma turma usando o código de convite

    const handleEntrarComCodigo = async (
        codigo: string,
    ): Promise<void> => {
        const codigoLimpo = codigo.trim();

        if (!codigoLimpo) {
            mostrarSnackbar(
                'Informe o código de convite da turma.',
                'error',
            );
            return;
        }

        try {
            const inscricao = await entrarEmTurma.mutateAsync(codigoLimpo);

            setModalEntrarOpen(false);

            mostrarSnackbar(
                `Você entrou na turma ${inscricao.nomeDisciplina ?? inscricao.nomeTurma}!`,
                'success',
            );

            // Remove /entrar/CODIGO da URL sem desmontar a página
            if (codigo) {
                navigate('/aluno/turmas', { replace: true });
            }
        } catch (erro) {
            mostrarSnackbar(obterMensagemErro(erro), 'error');
        }
    };

    const handleFecharModal = () => {
        setModalEntrarOpen(false);

        if (codigo) {
            navigate('/aluno/turmas', { replace: true });
        }
    };


    // O controller informado ainda não possui endpoint para abrir a sala.
    const handleVerSala = (turma: Turma) => {
        navigate(`/aluno/turmas/${turma.id}`)
    };

    const handleNotificacaoAction = async (
        notificacao: Notificacao,
    ): Promise<void> => {
        if (!notificacao.acaoUrl) {
            mostrarSnackbar('Esta notificação não possui um destino disponível.', 'error');
            return;
        }

        try {
            await marcarNotificacaoVisualizada.mutateAsync(notificacao.id);
            navigate(notificacao.acaoUrl);
        } catch (erro) {
            mostrarSnackbar(obterMensagemErro(erro), 'error');
        }
    };

    const handleMarcarTodasComoLidas = async (): Promise<void> => {
        try {
            await marcarTodasNotificacoesVisualizadas.mutateAsync();
            mostrarSnackbar('Todas as notificações foram marcadas como lidas.', 'success');
        } catch (erro) {
            mostrarSnackbar(obterMensagemErro(erro), 'error');
        }
    };

    return (
        <Box
            sx={{
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--tutoria-fundo, #F8FAFC)',
            }}
        >

            {/* Conteúdo principal */}
            <Box
                component="section"
                sx={{
                    flex: 1,
                    py: { xs: 3, sm: 4, md: 5 },
                }}
            >
                <Container maxWidth="md">
                    {/* MINHAS TURMAS */}
                    {activeTab === 'turmas' && (
                        carregando ? (
                            <Stack spacing={3}>
                                {/* Saudação do aluno */}
                                <SaudacaoUsuario
                                    nome={primeiroNome}
                                />

                                {/* Título */}
                                <Box
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                    }}
                                >
                                    <Typography
                                        data-tutorial="aluno-minhas-turmas"
                                        variant="h6"
                                        component="h2"
                                        sx={{
                                            color: 'var(--tutoria-texto-secundario, #475569)',
                                            fontWeight: 600,
                                            fontSize: {
                                                xs: '1rem',
                                                sm: '1.1rem',
                                            },
                                            fontFamily:
                                                'Poppins, sans-serif',
                                        }}
                                    >
                                        Minhas turmas
                                    </Typography>
                                </Box>

                                <Stack
                                    alignItems="center"
                                    justifyContent="center"
                                    spacing={2}
                                    sx={{ py: 8 }}
                                >
                                    <CircularProgress
                                        sx={{ color: 'var(--tutoria-link, #056AB5)' }}
                                    />

                                    <Typography
                                        sx={{
                                            color: 'var(--tutoria-texto-secundario, #64748B)',
                                            fontFamily:
                                                'Poppins, sans-serif',
                                        }}
                                    >
                                        Carregando suas turmas...
                                    </Typography>
                                </Stack>
                            </Stack>
                        ) : erroCarregamento && turmas?.length === 0 ? (
                            <Stack spacing={3}>
                                <SaudacaoUsuario
                                    nome={primeiroNome}
                                />

                                <Box
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                    }}
                                >
                                    <Typography
                                        data-tutorial="aluno-minhas-turmas"
                                        variant="h6"
                                        component="h2"
                                        sx={{
                                            color: 'var(--tutoria-texto-secundario, #475569)',
                                            fontWeight: 600,
                                            fontSize: {
                                                xs: '1rem',
                                                sm: '1.1rem',
                                            },
                                            fontFamily:
                                                'Poppins, sans-serif',
                                        }}
                                    >
                                        Minhas turmas
                                    </Typography>
                                </Box>

                                <Alert severity="error">
                                    {erroCarregamento}
                                </Alert>
                            </Stack>
                        ) : turmas?.length === 0 ? (
                            <PrimeiroAcessoView
                                nomeAluno={primeiroNome}
                                onEntrarCodigo={handleEntrarComCodigo}
                            />
                        ) : (
                            <Stack spacing={3}>
                                {/* Saudação do aluno */}
                                <SaudacaoUsuario
                                    nome={primeiroNome}
                                />

                                {/* Título */}
                                <Box
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                    }}
                                >
                                    <Typography
                                        data-tutorial="aluno-minhas-turmas"
                                        variant="h6"
                                        component="h2"
                                        sx={{
                                            color: 'var(--tutoria-texto-secundario, #475569)',
                                            fontWeight: 600,
                                            fontSize: {
                                                xs: '1rem',
                                                sm: '1.1rem',
                                            },
                                            fontFamily:
                                                'Poppins, sans-serif',
                                        }}
                                    >
                                        Minhas turmas
                                    </Typography>
                                </Box>

                                {/* Cards das turmas */}
                                <Grid container spacing={2.5}>
                                    {turmas?.map((turma) => (
                                        <Grid
                                            size={{ xs: 12, sm: 6 }}
                                            key={turma.id}
                                        >
                                            <TurmaCard
                                                turma={turma}
                                                onVerSala={handleVerSala}
                                            />
                                        </Grid>
                                    ))}
                                </Grid>
                            </Stack>
                        )
                    )}

                    {/* NOTIFICAÇÕES */}
                    {activeTab === 'notificacoes' && (
                        <Stack spacing={3}>
                            <Typography
                                variant="h5"
                                component="h1"
                                sx={{
                                    color: 'var(--tutoria-link, #056AB5)',
                                    fontWeight: 800,
                                    fontSize: {
                                        xs: '1.35rem',
                                        sm: '1.6rem',
                                    },
                                    fontFamily:
                                        'Poppins, sans-serif',
                                }}
                            >
                                Notificações
                            </Typography>

                            <Stack spacing={2.5}>
                                {carregandoNotificacoes ? (
                                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                                        <CircularProgress sx={{ color: 'var(--tutoria-link, #056AB5)' }} />
                                    </Box>
                                ) : erroNotificacoes ? (
                                    <Alert severity="error">
                                        {obterMensagemErro(erroNotificacoes)}
                                    </Alert>
                                ) : notificacoes.length === 0 ? (
                                    <Typography sx={{ color: 'var(--tutoria-texto-secundario, #64748B)', py: 3 }}>
                                        Você não possui notificações
                                    </Typography>
                                ) : (
                                    <>
                                        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                            <Button
                                                variant="contained"
                                                onClick={() => void handleMarcarTodasComoLidas()}
                                                disabled={!temNotificacoesNaoVisualizadas || marcarTodasNotificacoesVisualizadas.isPending}
                                                sx={{
                                                    borderRadius: '24px',
                                                    textTransform: 'none',
                                                    fontFamily: 'Poppins, sans-serif',
                                                    fontWeight: 600,
                                                }}
                                            >
                                                {marcarTodasNotificacoesVisualizadas.isPending
                                                    ? 'Marcando...'
                                                    : 'Marcar todas como lidas'}
                                            </Button>
                                        </Box>
                                        {notificacoes.map((notificacao) => (
                                            <NotificacaoCard
                                                key={notificacao.id}
                                                notificacao={notificacao}
                                                onAction={handleNotificacaoAction}
                                            />
                                        ))}
                                    </>
                                )}
                            </Stack>
                        </Stack>
                    )}

                    {/* DESEMPENHO */}
                    {activeTab === 'desempenho' && (
                        <Stack
                            spacing={3}
                            alignItems="center"
                            sx={{
                                py: 6,
                                textAlign: 'center',
                            }}
                        >
                            <Typography
                                variant="h5"
                                sx={{
                                    color: 'var(--tutoria-link, #056AB5)',
                                    fontWeight: 800,
                                    fontFamily:
                                        'Poppins, sans-serif',
                                }}
                            >
                                Desempenho
                            </Typography>

                            <Typography
                                sx={{
                                    color: 'var(--tutoria-texto-secundario, #64748B)',
                                    maxWidth: 400,
                                    fontFamily:
                                        'Poppins, sans-serif',
                                }}
                            >
                                Aqui você poderá acompanhar seus
                                critérios de avaliação, notas de
                                problemas e gráficos de evolução.
                            </Typography>
                        </Stack>
                    )}

                </Container>
            </Box>

            {/* Botão flutuante para adicionar turma */}
            {activeTab === 'turmas' && (
                <Fab
                    data-tutorial="aluno-adicionar-turma"
                    color="secondary"
                    aria-label="Adicionar turma"
                    onClick={() =>
                        setModalEntrarOpen(true)
                    }
                    sx={{
                        position: 'fixed',
                        bottom: { xs: 24, sm: 32 },
                        right: { xs: 20, sm: 32 },
                        width: 58,
                        height: 58,
                        backgroundColor: 'var(--tutoria-botao-secundario, #FC5020)',
                        boxShadow:
                            '0 8px 24px rgba(252, 80, 32, 0.38)',
                        '&:hover': {
                            backgroundColor: 'var(--tutoria-botao-secundario-hover, #D93D13)',
                        },
                    }}
                >
                    <AddRoundedIcon
                        sx={{
                            fontSize: 32,
                            color: '#FFFFFF',
                        }}
                    />
                </Fab>
            )}

            {/* Modal de entrada em sala */}
            <EntrarSalaModal
                open={modalEntrarOpen}
                onClose={handleFecharModal}
                onEntrarCodigo={handleEntrarComCodigo}
                initialCodigo={codigo ?? ''}
            />

            {/* Feedback das operações */}
            <Snackbar
                open={snackbar.open}
                autoHideDuration={4000}
                onClose={() =>
                    setSnackbar((anterior) => ({
                        ...anterior,
                        open: false,
                    }))
                }
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'center',
                }}
            >
                <Alert
                    severity={snackbar.severity}
                    onClose={() =>
                        setSnackbar((anterior) => ({
                            ...anterior,
                            open: false,
                        }))
                    }
                    sx={{
                        borderRadius: '14px',
                        fontFamily: 'Poppins, sans-serif',
                        boxShadow:
                            '0 6px 20px rgba(0, 0, 0, 0.12)',
                    }}
                >
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box>
    );
}
