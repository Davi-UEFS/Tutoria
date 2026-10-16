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
} from '@mui/material';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';

// Ícones MUI
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import PeopleOutlineOutlinedIcon from '@mui/icons-material/PeopleOutlineOutlined';
import AddIcon from '@mui/icons-material/Add';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import CloseIcon from '@mui/icons-material/Close';

// Assets
import logoSvg from '../../assets/vertical_logo.svg';
import logoSvgInvertida from '../../assets/vertical_logo_negativa.svg';

export interface UserProfile {
  nome: string;
  cargo: string;
  fotoUrl?: string;
  papel: 'tutor' | 'aluno' | 'admin';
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

        // Verifica se é Admin
        const isAdminRole = parsed.tipo === 'ADMIN';

        // Verifica se é Tutor/Professor
        const isTutorRole =
            parsed.tipo === 'TUTOR' ||
            parsed.papel === 'tutor' ||
            parsed.tipo === 'PROFESSOR' ||
            parsed.role === 'tutor';

        return {
          nome: parsed.nome || 'Usuário',
          cargo: isAdminRole ? 'Administrador' : isTutorRole ? 'Professor' : 'Estudante',
          fotoUrl: parsed.fotoUrl || parsed.fotoPerfilUrl || undefined,
          papel: isAdminRole ? 'admin' : isTutorRole ? 'tutor' : 'aluno',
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

  const isAdmin = usuario.papel === 'admin';
  const isTutor = usuario.papel === 'tutor';
  const homePath = isAdmin ? '/admin/tutores' : (isTutor ? '/home-tutor' : '/home');

  // 1. Links do menu horizontal (Desktop) adaptados ao papel
  const menuItems = isAdmin
      ? [
        { label: 'Tutores', path: '/admin/tutores' },
        { label: 'Modelos', path: '/admin/modelos' },
      ]
      : isTutor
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
  const drawerItems = isAdmin
      ? [
        { label: 'Tutores', path: '/admin/tutores', icon: <PeopleOutlineOutlinedIcon /> },
        { label: 'Modelos', path: '/admin/modelos', icon: <CheckBoxOutlinedIcon /> },
      ]
      : isTutor
          ? [
            { label: 'Minhas turmas', path: '/home-tutor', icon: <HomeOutlinedIcon /> },
            { label: 'Modelos de Avaliações', path: '/modelos', icon: <CheckBoxOutlinedIcon /> },
            { label: 'Notificações', path: '/notificacoes', icon: <NotificationsNoneOutlinedIcon /> },
            { label: 'Perfil', path: '/perfil', icon: <PersonOutlineOutlinedIcon /> },
          ]
          : [
            { label: 'Minhas turmas', path: '/turmas', icon: <HomeOutlinedIcon /> },
            { label: 'Desempenho', path: '/desempenho', icon: <BarChartOutlinedIcon /> },
            { label: 'Notificações', path: '/notificacoes', icon: <NotificationsNoneOutlinedIcon /> },
            { label: 'Perfil', path: '/perfil', icon: <PersonOutlineOutlinedIcon /> },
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

              {/* DIREITA: Abre o Drawer ao clicar (hambúrguer para Admin, avatar para os demais) */}
              <Box
                  onClick={toggleDrawer(true)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    cursor: 'pointer',
                  }}
              >
                {/* Nome e Cargo visíveis no desktop apenas para Tutor */}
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

                {isAdmin ? (
                    <IconButton aria-label="menu de navegação" edge="end">
                      <MenuIcon sx={{ color: '#0066B3' }} />
                    </IconButton>
                ) : (
                    <Avatar
                        src={usuario.fotoUrl}
                        alt={usuario.nome}
                        sx={{
                          width: 42,
                          height: 42,
                          border: '2px solid #0066B3',
                        }}
                    />
                )}
              </Box>
            </Toolbar>
          </Container>
        </AppBar>

        {/* MENU LATERAL (DRAWER) */}
        <Drawer
            anchor="right"
            open={drawerOpen}
            onClose={toggleDrawer(false)}
            sx={{
              '& .MuiDrawer-paper': {
                width: { xs: '280px', sm: '320px' },
                backgroundColor: '#0066B3',
                color: '#FFFFFF',
                px: 3,
                py: 3,
                display: 'flex',
                flexDirection: 'column',
                justify: 'space-between',
              },
            }}
        >
          <Box>
            {/* Cabeçalho do Menu: Logo + Botão Fechar */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Box
                  component="img"
                  src={logoSvgInvertida}
                  alt="Logo Tutoria"
                  sx={{ height: 32 }}
              />
              <IconButton onClick={toggleDrawer(false)} sx={{ color: '#FFFFFF' }}>
                <CloseIcon />
              </IconButton>
            </Box>

            {/* Dados do Usuário no Drawer (Foto, Nome e Cargo) */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', my: 2 }}>
              <Avatar
                  src={usuario.fotoUrl}
                  alt={usuario.nome}
                  sx={{
                    width: 80,
                    height: 80,
                    border: '3px solid #52A1DF',
                    mb: 1.5,
                  }}
              />
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '18px' }}>
                {usuario.nome}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8, fontSize: '13px' }}>
                {usuario.cargo}
              </Typography>
            </Box>

            {/* Lista de Opções */}
            <List sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
              {drawerItems.map((item) => {
                const isSelected = location.pathname === item.path;
                return (
                    <ListItem disablePadding key={item.label}>
                      <ListItemButton
                          onClick={() => handleNavigate(item.path)}
                          sx={{
                            borderRadius: '12px',
                            backgroundColor: isSelected ? '#0084EA' : 'transparent',
                            py: 1.2,
                            '&:hover': {
                              backgroundColor: '#0070CE',
                            },
                          }}
                      >
                        <ListItemIcon sx={{ color: '#FFFFFF', minWidth: '40px' }}>
                          {item.icon}
                        </ListItemIcon>
                        <ListItemText
                            primary={
                              <Typography
                                  sx={{
                                    fontSize: '15px',
                                    fontWeight: isSelected ? 600 : 400,
                                  }}
                              >
                                {item.label}
                              </Typography>
                            }
                        />
                      </ListItemButton>
                    </ListItem>
                );
              })}

              {/* Botão de Criar Turma (Exclusivo para Tutor) */}
              {isTutor && (
                  <ListItem disablePadding sx={{ mt: 1 }}>
                    <ListItemButton
                        onClick={() => handleNavigate('/turmas/criar')}
                        sx={{
                          borderRadius: '12px',
                          backgroundColor: '#0070CE',
                          py: 1.2,
                          '&:hover': {
                            backgroundColor: '#005CAA',
                          },
                        }}
                    >
                      <ListItemIcon sx={{ color: '#FFFFFF', minWidth: '40px' }}>
                        <AddIcon />
                      </ListItemIcon>
                      <ListItemText
                          primary={
                            <Typography sx={{ fontSize: '15px', fontWeight: 500 }}>
                              Criar turma
                            </Typography>
                          }
                      />
                    </ListItemButton>
                  </ListItem>
              )}
            </List>
          </Box>

          {/* Rodapé: Botão Sair */}
          <Box>
            <Button
                fullWidth
                variant="contained"
                startIcon={<LogoutIcon />}
                onClick={handleLogout}
                sx={{
                  backgroundColor: '#004C87',
                  color: '#FFFFFF',
                  borderRadius: '12px',
                  textTransform: 'none',
                  py: 1.5,
                  fontWeight: 600,
                  fontSize: '15px',
                  boxShadow: 'none',
                  '&:hover': {
                    backgroundColor: '#003A68',
                    boxShadow: 'none',
                  },
                }}
            >
              Sair
            </Button>
          </Box>
        </Drawer>

        {/* CONTEÚDO PRINCIPAL */}
        <Box
            component="main"
            sx={{
              flexGrow: 1,
              minHeight: 'calc(100vh - 73px)',
              py: isPasswordResetPage ? 0 : isAdmin ? 3 : { xs: 0, sm: 3 },
              bgcolor: isPasswordResetPage ? '#FFFFFF' : '#F8FAFC',
              width: isPasswordResetPage ? '100vw' : 'auto',
            }}
        >
          <Container
              maxWidth={isPasswordResetPage ? false : 'lg'}
              disableGutters={isPasswordResetPage}
              sx={{
                px: isPasswordResetPage ? 0 : isAdmin ? undefined : { xs: 0, sm: 3 },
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