import {
  Box,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Avatar,
  Badge,
  Button,
  Stack,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined';
import HelpOutlineRoundedIcon from '@mui/icons-material/HelpOutlineRounded';
import AlternarTema from './AlternarTema';
import { funcionalidadesNavegacao } from '../config/navegacao';

export type SidebarTab = 'turmas' | 'desempenho' | 'notificacoes' | 'perfil' | 'modelos';

export interface AppSidebarProps {
  open: boolean;
  onClose: () => void;
  activeTab?: SidebarTab;
  onSelectTab?: (tab: SidebarTab) => void;
  onAddTurma?: () => void;
  onStartTutorial?: () => void;
  userName?: string;
  userRole?: string;
  userAvatarUrl?: string;
  notificationCount?: number;
}

export default function AppSidebar({
  open,
  onClose,
  activeTab = 'turmas',
  onSelectTab,
  onAddTurma,
  onStartTutorial,
  userName = 'João Silva',
  userRole = 'Estudante',
  userAvatarUrl,
  notificationCount = 0,
}: AppSidebarProps) {
  const handleTabClick = (tab: SidebarTab) => {
    if (onSelectTab) {
      onSelectTab(tab);
    }
    onClose();
  };

  const handleAddClick = () => {
    if (onAddTurma) {
      onAddTurma();
    }
    onClose();
  };

  const handleLogout = () => {
    localStorage.removeItem('@token');
    localStorage.removeItem('@user');
    window.location.href = '/login';
  };

  const navItems: Array<{
    tab: SidebarTab;
    label: string;
    icon: React.ReactNode;
  }> = [
      {
        tab: 'turmas',
        label: 'Minhas turmas',
        icon: <HomeRoundedIcon />,
      },
      {
        tab: 'desempenho',
        label: 'Desempenho',
        icon: <BarChartRoundedIcon />,
      },
      {
        tab: 'notificacoes',
        label: 'Notificações',
        icon: <NotificationsRoundedIcon />,
      },
      {
        tab: 'perfil',
        label: 'Perfil',
        icon: <PersonOutlineRoundedIcon />,
      },
    ];

  if (userRole === 'Professor') {
    navItems.splice(1, 1, {
      tab: 'modelos',
      label: 'Modelos de avaliações',
      icon: <CheckBoxOutlinedIcon />,
    });
  }

  const visibleNavItems = (userRole === 'Administrador' ? [] : navItems).filter(
    (item) => {
      if (item.tab === 'modelos') {
        return funcionalidadesNavegacao.modelos;
      }
      if (item.tab === 'notificacoes') {
        return funcionalidadesNavegacao.notificacoes && userRole !== 'Professor';
      }
      return true;
    },
  );

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: 290, sm: 330 },
          backgroundColor: 'var(--tutoria-menu-inicio, #056AB5)',
          backgroundImage: 'linear-gradient(180deg, var(--tutoria-menu-inicio, #056AB5), var(--tutoria-menu-fim, #04538E))',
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
            onClick={onClose}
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
        <Stack
          alignItems="center"
          spacing={1.2}
          sx={{ mb: 4, textAlign: 'center' }}
        >
          <Avatar
            src={userAvatarUrl}
            alt={userName}
            sx={{
              width: 84,
              height: 84,
              border: '3.5px solid rgba(255, 255, 255, 0.45)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.18)',
              bgcolor: 'var(--tutoria-menu-fim, #04538E)',
              color: '#FFFFFF',
              fontSize: '1.75rem',
              fontWeight: 700,
            }}
          >
            {userName ? userName.charAt(0).toUpperCase() : 'J'}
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
              {userName}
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
              {userRole}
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
          {visibleNavItems.map((item) => {
            const isActive = activeTab === item.tab;

            return (
              <ListItemButton
                key={item.tab}
                onClick={() => handleTabClick(item.tab)}
                aria-current={isActive ? 'page' : undefined}
                sx={{
                  borderRadius: '14px',
                  py: 1.2,
                  px: 2,
                  color: '#FFFFFF',
                  backgroundColor: isActive
                    ? 'var(--tutoria-botao-primario, #0091FF)'
                    : 'transparent',
                  boxShadow: isActive
                    ? '0 4px 12px rgba(0, 145, 255, 0.35)'
                    : 'none',
                  transition: 'all 0.2s ease-in-out',
                  '&:hover': {
                    backgroundColor: isActive
                      ? 'var(--tutoria-botao-primario-hover, #0083E8)'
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
                  {item.tab === 'notificacoes' && notificationCount > 0 ? (
                    <Badge
                      variant="dot"
                      color="error"
                      aria-label="Há notificações não visualizadas"
                    >
                      {item.icon}
                    </Badge>
                  ) : item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  slotProps={{
                    primary: {
                      sx: {
                        fontWeight: isActive ? 700 : 500,
                        fontSize: '0.95rem',
                        fontFamily: 'Poppins, sans-serif',
                      },
                    },
                  }}
                />
              </ListItemButton>
            );
          })}
        </List>

        {/* Botão Adicionar Turma */}
        <Box sx={{ mb: 'auto', mt: 1 }}>
          {userRole !== 'Administrador' && (
            <Button
              fullWidth
              onClick={() => {
                onStartTutorial?.();
                onClose();
              }}
              startIcon={<HelpOutlineRoundedIcon />}
              sx={{
                mb: 1.5,
                color: '#FFFFFF',
                borderRadius: '14px',
                py: 1.2,
                px: 2,
                fontSize: '0.95rem',
                fontWeight: 600,
                textTransform: 'none',
                fontFamily: 'Poppins, sans-serif',
                justifyContent: 'center',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                },
              }}
            >
              Tutorial do sistema
            </Button>
          )}
          <Button
            fullWidth
            onClick={handleAddClick}
            startIcon={<AddRoundedIcon />}
            sx={{
              display: userRole === 'Administrador' ? 'none' : undefined,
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
            {userRole === 'Professor' ? 'Criar turma' : 'Adicionar turma'}
          </Button>
        </Box>

        <Box sx={{ pt: 3 }}>
          <AlternarTema />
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
            {userRole === 'Administrador' ? 'Sair da conta' : 'Sair'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}
