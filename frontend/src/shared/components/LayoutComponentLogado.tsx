import React, { useState } from 'react';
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
import NotificationsNoneOutlinedIcon from '@mui/icons-material/NotificationsNoneOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import AddIcon from '@mui/icons-material/Add';
import LogoutIcon from '@mui/icons-material/Logout';
import CloseIcon from '@mui/icons-material/Close';

// Assets
import logoSvg from '../../assets/vertical_logo.svg';
import logoSvgInvertida from '../../assets/vertical_logo_negativa.svg';


interface UserProfile {
  nome: string;
  cargo: string;
  fotoUrl?: string;
  papel: 'tutor' | 'aluno';
}

export default function LayoutComponentLogado() {
  const navigate = useNavigate();
  const location = useLocation();

  // Controle do menu lateral (Drawer)
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleDrawer = (open: boolean) => () => {
    setDrawerOpen(open);
  };

  // Dados do usuário
  const usuario: UserProfile = {
    nome: 'Paulo Freire',
    cargo: 'Professor',
    fotoUrl: 'https://i.pravatar.cc/150?img=11',
    papel: 'tutor',
  };

  const isTutor = usuario.papel === 'tutor';

  // Links do menu horizontal (Desktop)
  const menuItems = [
    { label: 'Início', path: '/home-tutor' },
    { label: 'Minhas Turmas', path: '/turmas' },
    { label: 'Modelos', path: '/modelos' },
    { label: 'Ajuda', path: '/ajuda' },
  ];

  // Itens do Drawer Lateral conforme a imagem
  const drawerItems = [
    { label: 'Minhas turmas', path: '/turmas', icon: <HomeOutlinedIcon /> },
    { label: 'Modelos de Avaliações', path: '/modelos', icon: <CheckBoxOutlinedIcon /> },
    { label: 'Notificações', path: '/notificacoes', icon: <NotificationsNoneOutlinedIcon /> },
    { label: 'Perfil', path: '/perfil', icon: <PersonOutlineOutlinedIcon /> },
  ];

  const handleNavigate = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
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
            
            {/* ESQUERDA: Logo + Badge "PROFESSOR" */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                component="img"
                src={logoSvg}
                alt="Logo Tutoria"
                sx={{ height: 32, width: 'auto', cursor: 'pointer' }}
                onClick={() => navigate('/')}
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

      {/* MENU LATERAL (DRAWER) CONFORME O FIGMA */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={toggleDrawer(false)}
        sx={{
          '& .MuiDrawer-paper': {
            width: { xs: '280px', sm: '320px' },
            backgroundColor: '#0066B3', // Fundo Azul conforme a foto
            color: '#FFFFFF',
            px: 3,
            py: 3,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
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
              sx={{
                height: 32,
                //filter: 'brightness(0) invert(1)', // Deixa a logo branca para contrastar com o fundo azul
              }}
            />
            <IconButton onClick={toggleDrawer(false)} sx={{ color: '#FFFFFF' }}>
              <CloseIcon />
            </IconButton>
          </Box>

          {/* Dados do Usuário */}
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
            {isTutor && (
              <>
                <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '18px' }}>
                  {usuario.nome}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.8, fontSize: '13px' }}>
                  {usuario.cargo}
                </Typography>
              </>
            )}
          </Box>

          {/* Lista de Opções */}
          <List sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
            {drawerItems.map((item, index) => {
              const isSelected = index === 0; // Exemplo de item selecionado/destacado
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

            {/* Botão de Criar Turma */}
            {isTutor && (
              <ListItem disablePadding sx={{ mt: 1 }}>
                <ListItemButton
                  onClick={() => handleNavigate('/criar-turma')}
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
            onClick={() => {
              /* Lógica de logout */
              setDrawerOpen(false);
            }}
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
      <Box component="main" sx={{ flexGrow: 1, py: 3 }}>
        <Container maxWidth="lg">
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}