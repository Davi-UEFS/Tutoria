import { useMemo, useState } from 'react';
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Avatar,
  Container,
  Button,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
} from '@mui/material';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';

// Ícones MUI
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined';
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';

// Assets
import logoSvg from '../../assets/vertical_logo.svg';

export interface UserProfile {
  nome: string;
  cargo: string;
  fotoUrl?: string;
  papel: 'tutor' | 'aluno';
}

export default function LayoutComponentLogado() {
  const navigate = useNavigate();
  const location = useLocation();
  const isPasswordResetPage = location.pathname === '/redefinir-senha';

  const usuario = useMemo<UserProfile>(() => {
    try {
      const rawUser = localStorage.getItem('@user');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);

        // Verifica se é Tutor/Professor (ajuste 'TUTOR' ou 'PROFESSOR' conforme o retorno exato do seu backend)
        const isTutorRole =
          parsed.tipo === 'TUTOR' ||
          parsed.papel === 'tutor' ||
          parsed.tipo === 'PROFESSOR' ||
          parsed.role === 'tutor';

        return {
          nome: parsed.nome || 'Usuário',
          cargo: isTutorRole ? 'Professor' : 'Estudante',
          fotoUrl: parsed.fotoUrl || parsed.fotoPerfilUrl || undefined,
          papel: isTutorRole ? 'tutor' : 'aluno',
        };
      }
    } catch (e) {
      console.error('Erro ao ler usuário do localStorage', e);
    }
    return {
      nome: 'Usuário',
      cargo: 'Estudante',
      papel: 'aluno',
    };
  }, []);

  // Controle do menu lateral (Drawer)
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleDrawer = (open: boolean) => () => {
    setDrawerOpen(open);
  };

  const isTutor = usuario.papel === 'tutor';
  const homePath = isTutor ? '/home-tutor' : '/home';

  // 1. Links do menu horizontal (Desktop) adaptados ao papel
  const menuItems = isTutor
    ? [
      { label: 'Início', path: '/home-tutor' },
      { label: 'Minhas Turmas', path: '/home-tutor' },
      { label: 'Modelos', path: '/modelos' },
      { label: 'Ajuda', path: '/ajuda' },
    ]
    : [
      { label: 'Início', path: '/home' },
      { label: 'Minhas Turmas', path: '/turmas' },
      { label: 'Ajuda', path: '/ajuda' },
    ];

  // 2. Itens do Drawer Lateral adaptados ao papel
  const drawerItems = isTutor
    ? [
      { label: 'Minhas turmas', path: '/home-tutor', icon: <HomeRoundedIcon /> },
      { label: 'Modelos de Avaliações', path: '/modelos', icon: <CheckBoxOutlinedIcon /> },
      { label: 'Notificações', path: '/notificacoes', icon: <NotificationsRoundedIcon /> },
      { label: 'Perfil', path: '/perfil', icon: <PersonOutlineRoundedIcon /> },
    ]
    : [
      { label: 'Minhas turmas', path: '/turmas', icon: <HomeRoundedIcon /> },
      { label: 'Desempenho', path: '/desempenho', icon: <BarChartRoundedIcon /> },
      { label: 'Notificações', path: '/notificacoes', icon: <NotificationsRoundedIcon /> },
      { label: 'Perfil', path: '/perfil', icon: <PersonOutlineRoundedIcon /> },
    ];

  const handleNavigate = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('@token');
    localStorage.removeItem('@user');
    localStorage.removeItem('token');
    setDrawerOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        bgcolor: isPasswordResetPage ? '#FFFFFF' : '#F8FAFC',
      }}
    >
      {/* HEADER / TOOLBAR */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: '#FFFFFF',
          borderBottom: 1,
          borderColor: '#E0E0E0',
          py: 0.5,
        }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', minHeight: '64px' }}>

            {/* ESQUERDA: Logo + Badge "PROFESSOR" (Apenas Tutor) */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                component="img"
                src={logoSvg}
                alt="Logo Tutoria"
                sx={{ height: 32, width: 'auto', cursor: 'pointer' }}
                onClick={() => navigate(homePath)}
              />

              {isTutor && (
                <Box
                  sx={{
                    bgcolor: '#E8F1F8',
                    color: '#0066B3',
                    fontSize: '11px',
                    fontWeight: 700,
                    px: 1.2,
                    py: 0.4,
                    borderRadius: '6px',
                    letterSpacing: '0.5px',
                  }}
                >
                  PROFESSOR
                </Box>
              )}
            </Box>

            {/* CENTRO: Links de Navegação (Desktop) */}
            <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 4, alignItems: 'center' }}>
              {menuItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Button
                    key={item.label}
                    onClick={() => navigate(item.path)}
                    disableRipple
                    sx={{
                      textTransform: 'none',
                      fontSize: '15px',
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? '#0066B3' : '#666666',
                      minWidth: 'auto',
                      p: 0,
                      '&:hover': {
                        bgcolor: 'transparent',
                        color: '#0066B3',
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </Box>

            {/* DIREITA: Perfil do Usuário (Abre o Drawer ao clicar) */}
            <Box
              onClick={toggleDrawer(true)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                cursor: 'pointer',
              }}
            >
              {/* Exibe Nome/Cargo apenas se for tutor */}
              {isTutor && (
                <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 700,
                      color: '#1B2A4A',
                      lineHeight: 1.2,
                      fontSize: '14px',
                    }}
                  >
                    {usuario.nome}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: '#888888',
                      fontSize: '12px',
                    }}
                  >
                    {usuario.cargo}
                  </Typography>
                </Box>
              )}

              <Avatar
                src={usuario.fotoUrl}
                alt={usuario.nome}
                sx={{
                  width: 42,
                  height: 42,
                  border: '2px solid #0066B3',
                }}
              />
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      {/* MENU LATERAL (DRAWER) */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={toggleDrawer(false)}
        PaperProps={{
          sx: {
            width: { xs: 290, sm: 330 },
            backgroundColor: '#056AB5',
            backgroundImage: 'linear-gradient(180deg, #056AB5 0%, #04538E 100%)',
            color: '#FFFFFF',
            borderTopLeftRadius: { xs: 20, sm: 24 },
            borderBottomLeftRadius: { xs: 20, sm: 24 },
            boxShadow: '-8px 0 32px rgba(0, 0, 0, 0.25)',
            overflowX: 'hidden',
          },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            py: 3,
            px: 2.5,
            position: 'relative',
          }}
        >
          {/* Botão Fechar no topo */}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
            <IconButton
              onClick={toggleDrawer(false)}
              aria-label="Fechar menu"
              sx={{
                color: '#FFFFFF',
                p: 0.75,
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                },
              }}
            >
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* Perfil do Usuário */}
          <Stack alignItems="center" spacing={1.2} sx={{ mb: 4, textAlign: 'center' }}>
            <Avatar
              src={usuario.fotoUrl}
              alt={usuario.nome}
              sx={{
                width: 84,
                height: 84,
                border: '3.5px solid rgba(255, 255, 255, 0.45)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.18)',
                bgcolor: 'primary.dark',
                fontSize: '1.75rem',
                fontWeight: 700,
              }}
            >
              {usuario.nome ? usuario.nome.charAt(0).toUpperCase() : 'J'}
            </Avatar>

            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: '#FFFFFF',
                  fontSize: '1.15rem',
                  lineHeight: 1.25,
                  fontFamily: 'Poppins, sans-serif',
                }}
              >
                {usuario.nome}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: 'rgba(255, 255, 255, 0.8)',
                  fontSize: '0.8rem',
                  fontWeight: 400,
                  fontFamily: 'Poppins, sans-serif',
                }}
              >
                {isTutor ? usuario.cargo : 'Estudante'}
              </Typography>
            </Box>
          </Stack>

          {/* Lista de Navegação */}
          <List
            disablePadding
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1.2,
              mb: 3,
            }}
          >
            {drawerItems.map((item) => {
              const isSelected = location.pathname === item.path;
              return (
                <ListItem disablePadding key={item.label}>
                  <ListItemButton
                    onClick={() => handleNavigate(item.path)}
                    sx={{
                      borderRadius: '14px',
                      py: 1.2,
                      px: 2,
                      color: '#FFFFFF',
                      backgroundColor: isSelected ? '#0091FF' : 'transparent',
                      boxShadow: isSelected
                        ? '0 4px 12px rgba(0, 145, 255, 0.35)'
                        : 'none',
                      transition: 'all 0.2s ease-in-out',
                      '&:hover': {
                        backgroundColor: isSelected
                          ? '#0083E8'
                          : 'rgba(255, 255, 255, 0.12)',
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 38,
                        color: '#FFFFFF',
                        '& svg': { fontSize: 22 },
                      }}
                    >
                      {item.icon}
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      slotProps={{
                        primary: {
                          sx: {
                            fontWeight: isSelected ? 700 : 500,
                            fontSize: '0.95rem',
                            fontFamily: 'Poppins, sans-serif',
                          },
                        },
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>

          {/* Botão Criar Turma (Exclusivo para Tutor) */}
          {isTutor && (
            <Box sx={{ mt: 1 }}>
              <Button
                fullWidth
                onClick={() => handleNavigate('/turmas/criar')}
                startIcon={<AddRoundedIcon />}
                sx={{
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  color: '#FFFFFF',
                  borderRadius: '14px',
                  py: 1.2,
                  px: 2,
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontFamily: 'Poppins, sans-serif',
                  justifyContent: 'center',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  backdropFilter: 'blur(4px)',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.25)',
                    borderColor: 'rgba(255, 255, 255, 0.4)',
                  },
                }}
              >
                Criar turma
              </Button>
            </Box>
          )}

          {/* Espaço flexível: mantém o botão Sair no rodapé */}
          <Box sx={{ flexGrow: 1 }} />

          {/* Botão Sair */}
          <Box sx={{ pt: 3 }}>
            <Button
              fullWidth
              onClick={handleLogout}
              startIcon={<LogoutRoundedIcon />}
              sx={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: '#FFFFFF',
                borderRadius: '14px',
                py: 1.2,
                fontSize: '0.9rem',
                fontWeight: 600,
                textTransform: 'none',
                fontFamily: 'Poppins, sans-serif',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.18)',
                },
              }}
            >
              Sair
            </Button>
          </Box>
        </Box>
      </Drawer>

      {/* CONTEÚDO PRINCIPAL */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minHeight: 'calc(100vh - 73px)',
          py: isPasswordResetPage ? 0 : { xs: 0, sm: 3 },
          bgcolor: isPasswordResetPage ? '#FFFFFF' : '#F8FAFC',
          width: isPasswordResetPage ? '100vw' : 'auto',
        }}
      >
        <Container
          maxWidth={isPasswordResetPage ? false : 'lg'}
          disableGutters={isPasswordResetPage}
          sx={{
            px: isPasswordResetPage ? 0 : { xs: 0, sm: 3 },
            width: isPasswordResetPage ? '100%' : undefined,
            maxWidth: isPasswordResetPage ? 'none' : undefined,
            margin: isPasswordResetPage ? 0 : undefined,
          }}
        >
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}
