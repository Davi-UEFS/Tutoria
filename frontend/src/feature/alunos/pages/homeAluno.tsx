import { useState, useMemo, useEffect, useCallback } from 'react';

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
} from '@mui/material';

import AddRoundedIcon from '@mui/icons-material/AddRounded';

import AppHeader from '../../../shared/components/AppHeader';
import AppSidebar, {
    type SidebarTab,
} from '../../../shared/components/AppSidebar';

import SaudacaoUsuario from '../components/SaudacaoUsuario';
import TurmaCard from '../components/TurmaCard';
import EntrarSalaModal from '../components/EntrarSalaModal';
import NotificacaoCard from '../components/NotificacaoCard';
import PrimeiroAcessoView from '../components/PrimeiroAcessoView';

import type { Turma, Notificacao } from '../types';
import { inscricaoService } from '../services/inscricaoService';
import { mapearInscricaoParaTurma } from '../services/mapearInscricaoParaTurma';

// As notificações ainda são demonstrativas, pois o controller informado
// não possui endpoints para listar notificações.
const NOTIFICACOES_INICIAIS: Notificacao[] = [
    {
        id: '1',
        tipo: 'pendente',
        badgeLabel: 'PENDENTE',
        tempo: 'Há 15 min',
        titulo: 'Autoavaliação Disponível · Sessão 03',
        descricao:
            'A sessão de acompanhamento foi concluída. Registre sua autoavaliação e avaliação por pares.',
        acaoLabel: 'Avaliar agora',
    },
    {
        id: '2',
        tipo: 'nota',
        badgeLabel: 'NOTA LANÇADA',
        tempo: 'Hoje, 10:30',
        titulo: 'Nota do Problema 1 Publicada',
        descricao:
            'Uma nova nota foi publicada. Consulte seu boletim e feedback.',
        notaValor: '8,35 / 10',
        acaoLabel: 'Ver boletim e feedback',
    },
];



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
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [modalEntrarOpen, setModalEntrarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<SidebarTab>('turmas');

    // Turmas carregadas do backend
    const [turmas, setTurmas] = useState<Turma[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);

    // Notificações temporárias, ainda sem integração com o backend
    const [notificacoes] = useState<Notificacao[]>(
        NOTIFICACOES_INICIAIS,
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
            nome: 'João Silva',
            role: 'Estudante',
            fotoPerfilUrl: undefined,
        };
    }, []);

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

    // Busca as turmas reais do aluno na API
    const carregarTurmas = useCallback(async () => {
        setCarregando(true);
        setErroCarregamento(null);

        try {
            const inscricoes =
                await inscricaoService.listarMinhasTurmas();

            const turmasMapeadas =
                inscricoes.map(mapearInscricaoParaTurma);

            setTurmas(turmasMapeadas);
        } catch (erro) {
            const mensagem = obterMensagemErro(erro);
            setErroCarregamento(mensagem);
            mostrarSnackbar(mensagem, 'error');
        } finally {
            setCarregando(false);
        }
    }, []);

    useEffect(() => {
        void carregarTurmas();
    }, [carregarTurmas]);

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
            const inscricao =
                await inscricaoService.entrarEmTurma(codigoLimpo);

            const novaTurma = mapearInscricaoParaTurma(inscricao);

            // Atualiza a interface com a inscrição retornada pela API.
            setTurmas((atuais) => {
                const semDuplicatas = atuais.filter(
                    (turma) => turma.id !== novaTurma.id,
                );

                return [novaTurma, ...semDuplicatas];
            });

            setModalEntrarOpen(false);

            mostrarSnackbar(
                `Você entrou na turma ${novaTurma.nome}!`,
                'success',
            );

            // Sincroniza a listagem com os dados mais recentes do backend.
            try {
                const inscricoes =
                    await inscricaoService.listarMinhasTurmas();

                setTurmas(
                    inscricoes.map(mapearInscricaoParaTurma),
                );
            } catch (erroAtualizacao) {
                // O ingresso já foi confirmado. Não informe que ele falhou
                // apenas porque a atualização posterior da lista falhou.
                console.error(
                    'Não foi possível atualizar a lista de turmas:',
                    erroAtualizacao,
                );
            }
        } catch (erro) {
            mostrarSnackbar(obterMensagemErro(erro), 'error');
        }
    };


    // O backend informado ainda não possui endpoint de entrada por link.
    const handleEntrarComLink = (_link: string) => {
        mostrarSnackbar(
            'A entrada por link ainda não está integrada. Utilize o código de convite.',
            'info',
        );
    };

    // O controller informado ainda não possui endpoint para abrir a sala.
    const handleVerSala = (turma: Turma) => {
        mostrarSnackbar(
            `A sala de ${turma.nome} ainda não está integrada.`,
            'info',
        );
    };

    // As ações das notificações também aguardam integração com o backend.
    const handleNotificacaoAction = (
        notificacao: Notificacao,
    ) => {
        mostrarSnackbar(
            `A ação "${notificacao.acaoLabel}" ainda não está integrada.`,
            'info',
        );
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#F8FAFC',
            }}
        >
            {/* Cabeçalho das páginas autenticadas */}
            <AppHeader
                onMenuClick={() => setSidebarOpen(true)}
            />

            {/* Menu lateral */}
            <AppSidebar
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                activeTab={activeTab}
                onSelectTab={(tab) => {
                    setActiveTab(tab);
                    setSidebarOpen(false);
                }}
                onAddTurma={() => setModalEntrarOpen(true)}
                userName={usuarioLogado.nome}
                userRole={usuarioLogado.role}
                userAvatarUrl={usuarioLogado.fotoPerfilUrl}
            />

            {/* Conteúdo principal */}
            <Box
                component="main"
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
                                        variant="h6"
                                        component="h2"
                                        sx={{
                                            color: '#475569',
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
                                        sx={{ color: '#056AB5' }}
                                    />

                                    <Typography
                                        sx={{
                                            color: '#64748B',
                                            fontFamily:
                                                'Poppins, sans-serif',
                                        }}
                                    >
                                        Carregando suas turmas...
                                    </Typography>
                                </Stack>
                            </Stack>
                        ) : erroCarregamento && turmas.length === 0 ? (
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
                                        variant="h6"
                                        component="h2"
                                        sx={{
                                            color: '#475569',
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
                        ) : turmas.length === 0 ? (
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
                                        variant="h6"
                                        component="h2"
                                        sx={{
                                            color: '#475569',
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
                                    {turmas.map((turma) => (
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
                                    color: '#056AB5',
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
                                {notificacoes.map(
                                    (notificacao) => (
                                        <NotificacaoCard
                                            key={notificacao.id}
                                            notificacao={notificacao}
                                            onAction={
                                                handleNotificacaoAction
                                            }
                                        />
                                    ),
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
                                    color: '#056AB5',
                                    fontWeight: 800,
                                    fontFamily:
                                        'Poppins, sans-serif',
                                }}
                            >
                                Desempenho
                            </Typography>

                            <Typography
                                sx={{
                                    color: '#64748B',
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

                    {/* PERFIL */}
                    {activeTab === 'perfil' && (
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
                                    color: '#056AB5',
                                    fontWeight: 800,
                                    fontFamily:
                                        'Poppins, sans-serif',
                                }}
                            >
                                Perfil do Aluno
                            </Typography>

                            <Typography
                                sx={{
                                    color: '#64748B',
                                    maxWidth: 400,
                                    fontFamily:
                                        'Poppins, sans-serif',
                                }}
                            >
                                {usuarioLogado.nome} ·{' '}
                                {usuarioLogado.role}
                            </Typography>
                        </Stack>
                    )}
                </Container>
            </Box>

            {/* Botão flutuante para adicionar turma */}
            {activeTab === 'turmas' && (
                <Fab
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
                        backgroundColor: '#FC5020',
                        boxShadow:
                            '0 8px 24px rgba(252, 80, 32, 0.38)',
                        '&:hover': {
                            backgroundColor: '#D93D13',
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
                onClose={() => setModalEntrarOpen(false)}
                onEntrarCodigo={handleEntrarComCodigo}
                onEntrarLink={handleEntrarComLink}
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