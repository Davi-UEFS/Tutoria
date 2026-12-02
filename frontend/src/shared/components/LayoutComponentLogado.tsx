import Footer from './Footer';
import { useEffect, useState } from 'react';
import {
    AppBar,
    Toolbar,
    Box,
    Typography,
    Avatar,
    Container,
    Button,
    Badge,
} from '@mui/material';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';

import AppSidebar, { type SidebarTab } from './AppSidebar';
import TutorialGuiado from './TutorialGuiado';
import { funcionalidadesNavegacao } from '../config/navegacao';
import { useContagemNotificacoesAluno } from '../../feature/alunos/hooks/useContagemNotificacoesAluno';

import logoSvg from '../../assets/vertical_logo.svg';

// Ajuste o caminho conforme a localização real do seu hook.
import { useBuscarMeuPerfil } from '../hooks/query/useBuscarMeuPerfil';

export interface UserProfile {
    nome: string;
    cargo: string;
    fotoUrl?: string;
    papel: 'tutor' | 'aluno';
}

export default function LayoutComponentLogado() {
    const navigate = useNavigate();
    const location = useLocation();

    const isPasswordResetPage =
        location.pathname === '/redefinir-senha';

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [tutorialAberto, setTutorialAberto] = useState(false);
    const [tutorialPendente, setTutorialPendente] = useState(false);

    // Busca o perfil utilizando o cache do TanStack Query.
    // O mesmo cache é compartilhado com a PerfilPage.
    const {
        data: perfil,
    } = useBuscarMeuPerfil();

    // O papel continua vindo do localStorage,
    // pois o endpoint de perfil não retorna essa informação.
    const rawUser = localStorage.getItem('@user');

    let usuarioLocal: any = null;

    try {
        usuarioLocal = rawUser
            ? JSON.parse(rawUser)
            : null;
    } catch (error) {
        console.error('Erro ao ler usuário do localStorage', error);
    }

    const isTutorRole =
        usuarioLocal?.tipo === 'TUTOR' ||
        usuarioLocal?.tipo === 'PROFESSOR' ||
        usuarioLocal?.papel === 'tutor' ||
        usuarioLocal?.role === 'tutor';

    // Dados do React Query têm prioridade.
    // O localStorage funciona como fallback.
    const usuario: UserProfile = {
        nome:
            perfil?.nome ??
            usuarioLocal?.nome ??
            'Usuário',

        cargo: isTutorRole
            ? 'Professor'
            : 'Estudante',

        fotoUrl:
            perfil?.fotoPerfilUrl ??
            usuarioLocal?.fotoUrl ??
            usuarioLocal?.fotoPerfilUrl ??
            undefined,

        papel: isTutorRole
            ? 'tutor'
            : 'aluno',
    };

    const isTutor = usuario.papel === 'tutor';
    const {
        data: notificacoesNaoVisualizadas = 0,
        error: erroContagemNotificacoes,
    } = useContagemNotificacoesAluno(!isTutor);

    const homePath = isTutor
        ? '/professor/turmas'
        : '/aluno/turmas';
    const identificadorUsuario =
        usuarioLocal?.id ?? usuarioLocal?.email ?? usuarioLocal?.nome ?? 'usuario';
    const chaveTutorial = `@tutorial-tutore:${usuario.papel}:${identificadorUsuario}`;

    useEffect(() => {
        if (location.pathname !== homePath || localStorage.getItem(chaveTutorial)) {
            return;
        }

        const timer = window.setTimeout(() => setTutorialAberto(true), 400);
        return () => window.clearTimeout(timer);
    }, [chaveTutorial, homePath, location.pathname]);

    useEffect(() => {
        if (tutorialPendente && location.pathname === homePath) {
            setTutorialPendente(false);
            setTutorialAberto(true);
        }
    }, [homePath, location.pathname, tutorialPendente]);

    const caminhos: Record<SidebarTab, string> = {
        turmas: isTutor
            ? '/professor/turmas'
            : '/aluno/turmas',

        desempenho: isTutor
            ? '/professor/desempenho'
            : '/aluno/desempenho',

        notificacoes: isTutor
            ? '/professor/notificacoes'
            : '/aluno/notificacoes',

        perfil: '/perfil',

        modelos: '/modelos',
    };

    const activeTab: SidebarTab | undefined =
        location.pathname === '/perfil' ||
        location.pathname === '/editar'
            ? 'perfil'
            : isTutor && location.pathname === caminhos.modelos
                ? 'modelos'
                : !isTutor &&
                    location.pathname === caminhos.desempenho
                    ? 'desempenho'
                    : location.pathname === caminhos.notificacoes
                        ? 'notificacoes'
                        : 'turmas';

    const menuItemsBase = isTutor
        ? [
            {
                label: 'Minhas turmas',
                path: caminhos.turmas,
            },
            {
                label: 'Modelos',
                path: caminhos.modelos,
            },
        ]
        : [
            {
                label: 'Minhas turmas',
                path: caminhos.turmas,
            },
        ];
    const menuItems = menuItemsBase.filter((item) => {
        if (item.path === caminhos.modelos) {
            return funcionalidadesNavegacao.modelos;
        }
        if (item.path === caminhos.notificacoes) {
            return funcionalidadesNavegacao.notificacoes && !isTutor;
        }
        return true;
    });

    const handleNavigate = (path: string) => {
        navigate(path);
        setDrawerOpen(false);
    };

    const handleIniciarTutorial = () => {
        setDrawerOpen(false);
        if (location.pathname !== homePath) {
            setTutorialPendente(true);
            navigate(homePath);
            return;
        }
        setTutorialAberto(true);
    };

    const handleFecharTutorial = () => {
        localStorage.setItem(chaveTutorial, 'concluido');
        setTutorialAberto(false);
    };

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: '100vh',
                bgcolor: isPasswordResetPage
                    ? 'var(--tutoria-painel, #FFFFFF)'
                    : 'var(--tutoria-fundo, #F8FAFC)',
            }}
        >
            {/* HEADER / TOOLBAR */}
            <AppBar
                position="sticky"
                elevation={0}
                sx={{
                    bgcolor: 'var(--tutoria-painel, #FFFFFF)',
                    borderBottom: 1,
                    borderColor: 'var(--tutoria-borda, #E0E0E0)',
                    py: 0.5,
                }}
            >
                <Container maxWidth="xl">
                    <Toolbar
                        disableGutters
                        sx={{
                            justifyContent: 'space-between',
                            minHeight: '64px',
                        }}
                    >
                        {/* ESQUERDA: Logo + Badge */}
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.5,
                            }}
                        >
                            <Box
                                component="img"
                                src={logoSvg}
                                alt="Logo Tutoria"
                                className="tutoria-logo"
                                width={150}
                                height={32}
                                sx={{
                                    width: 150,
                                    height: 32,
                                    objectFit: 'contain',
                                    display: 'block',
                                    flexShrink: 0,
                                    cursor: 'pointer',
                                }}
                                onClick={() => navigate(homePath)}
                            />

                            <Box
                                sx={{
                                    bgcolor: 'var(--tutoria-fundo-info, #E8F1F8)',
                                    color: 'var(--tutoria-link, #0066B3)',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    px: 1.2,
                                    py: 0.4,
                                    borderRadius: '6px',
                                    letterSpacing: '0.5px',
                                    flexShrink: 0,
                                }}
                            >
                                {isTutor ? 'PROFESSOR' : 'ALUNO'}
                            </Box>
                        </Box>

                        {/* CENTRO: Links de navegação */}
                        <Box
                            sx={{
                                display: {
                                    xs: 'none',
                                    md: 'flex',
                                },
                                gap: 4,
                                alignItems: 'center',
                            }}
                        >
                            {menuItems.map((item) => {
                                const isActive =
                                    location.pathname === item.path ||
                                    location.pathname.startsWith(`${item.path}/`);
                                return (
                                    <Button
                                        key={item.label}
                                        onClick={() =>
                                            navigate(item.path)
                                        }
                                        disableRipple
                                        startIcon={<HomeRoundedIcon />}
                                        sx={{
                                            textTransform: 'none',
                                            fontSize: '15px',
                                            fontWeight: 700,
                                            color: 'var(--tutoria-link, #0066B3)',
                                            minWidth: 'auto',
                                            px: 2,
                                            py: 1,
                                            borderRadius: '999px',
                                            bgcolor: isActive ? 'var(--tutoria-fundo-info, #E8F1F8)' : 'transparent',
                                            '&:hover': {
                                                bgcolor: 'var(--tutoria-fundo-info, #E8F1F8)',
                                                color: 'var(--tutoria-link, #0066B3)',
                                            },
                                            '& .MuiButton-startIcon': {
                                                mr: 0.75,
                                            },
                                        }}
                                    >
                                        {item.label}
                                    </Button>
                                );
                            })}
                        </Box>

                        {/* DIREITA: Perfil do usuário */}
                        <Box
                            component="button"
                            type="button"
                            aria-label="Abrir menu de navegação"
                            aria-expanded={drawerOpen}
                            onClick={() => setDrawerOpen(true)}
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.5,
                                cursor: 'pointer',
                                border: 0,
                                p: 0,
                                bgcolor: 'transparent',
                                '&:focus-visible': {
                                    outline: '2px solid var(--tutoria-link, #0066B3)',
                                    outlineOffset: 4,
                                    borderRadius: 2,
                                },
                            }}
                        >
                            <Box
                                sx={{
                                    textAlign: 'right',
                                    display: {
                                        xs: 'none',
                                        sm: 'block',
                                    },
                                    minWidth: 0,
                                    maxWidth: {
                                        sm: 140,
                                        lg: 220,
                                    },
                                }}
                            >
                                <Typography
                                    variant="body2"
                                    noWrap
                                    sx={{
                                        fontWeight: 700,
                                        color: 'var(--tutoria-texto, #1B2A4A)',
                                        lineHeight: 1.2,
                                        fontSize: '14px',
                                    }}
                                >
                                    {usuario.nome}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: 'var(--tutoria-texto-secundario, #888888)',
                                        fontSize: '12px',
                                    }}
                                >
                                    {isTutor ? 'Professor' : 'Aluno'}
                                </Typography>
                            </Box>

                            <Badge
                                color="error"
                                badgeContent={erroContagemNotificacoes ? '!' : notificacoesNaoVisualizadas}
                                max={99}
                                invisible={!erroContagemNotificacoes && notificacoesNaoVisualizadas === 0}
                                aria-label={
                                    erroContagemNotificacoes
                                        ? 'Não foi possível carregar a quantidade de notificações'
                                        : `${notificacoesNaoVisualizadas} notificações não visualizadas`
                                }
                                sx={{
                                    '& .MuiBadge-badge': {
                                        fontWeight: 700,
                                    },
                                }}
                            >
                                <Avatar
                                    src={usuario.fotoUrl}
                                    alt={usuario.nome}
                                    sx={{
                                        width: 42,
                                        height: 42,
                                        border: '2px solid var(--tutoria-link, #0066B3)',
                                    }}
                                />
                            </Badge>
                        </Box>
                    </Toolbar>
                </Container>
            </AppBar>

            {/* MENU LATERAL */}
            <AppSidebar
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                activeTab={
                    activeTab ??
                    (
                        location.pathname.startsWith('/turmas') ||
                        location.pathname === caminhos.turmas
                    )
                        ? 'turmas'
                        : undefined
                }
                onSelectTab={(tab) =>
                    handleNavigate(caminhos[tab])
                }
                onAddTurma={() =>
                    handleNavigate(
                        isTutor
                            ? '/turmas/criar'
                            : '/aluno/turmas?adicionar=1',
                    )
                }
                userName={usuario.nome}
                userRole={isTutor ? 'Professor' : 'Estudante'}
                userAvatarUrl={usuario.fotoUrl}
                notificationCount={isTutor ? 0 : notificacoesNaoVisualizadas}
                onStartTutorial={handleIniciarTutorial}
            />

            {/* CONTEÚDO PRINCIPAL */}
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    minHeight: 'calc(100vh - 73px)',
                    py: isPasswordResetPage
                        ? 0
                        : { xs: 0, sm: 3 },
                    bgcolor: isPasswordResetPage
                        ? 'var(--tutoria-painel, #FFFFFF)'
                        : 'var(--tutoria-fundo, #F8FAFC)',
                    width: isPasswordResetPage
                        ? '100vw'
                        : 'auto',
                }}
            >
                <Container
                    maxWidth={
                        isPasswordResetPage
                            ? false
                            : 'lg'
                    }
                    disableGutters={isPasswordResetPage}
                    sx={{
                        px: isPasswordResetPage
                            ? 0
                            : { xs: 0, sm: 3 },
                        width: isPasswordResetPage
                            ? '100%'
                            : undefined,
                        maxWidth: isPasswordResetPage
                            ? 'none'
                            : undefined,
                        margin: isPasswordResetPage
                            ? 0
                            : undefined,
                    }}
                >
                    <Outlet />
                </Container>
            </Box>
            <TutorialGuiado
                aberto={tutorialAberto}
                papel={usuario.papel}
                onFechar={handleFecharTutorial}
            />
            <Footer />
        </Box>
    );
}
