import { AppBar, Toolbar, IconButton, Box, Container } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { useNavigate } from 'react-router-dom';
import VerticalLogo from './VerticalLogo';

export interface AppHeaderProps {
  onMenuClick?: () => void;
}

/**
 * Header reutilizável para páginas autenticadas/internas da aplicação.
 * Distinto do PageHeader da Landing Page (que possui botões institucionais).
 */
export default function AppHeader({ onMenuClick }: AppHeaderProps) {
  const navigate = useNavigate();

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: '#FFFFFF',
        color: 'inherit',
        borderBottom: '1px solid #EEF2F6',
        zIndex: (theme) => theme.zIndex.appBar,
      }}
    >
      <Container maxWidth="lg" disableGutters sx={{ px: { xs: 2, sm: 3 } }}>
        <Toolbar
          disableGutters
          sx={{
            justifyContent: 'space-between',
            minHeight: { xs: 58, md: 68 },
          }}
        >
          {/* Logo Tutoria com link para /home */}
          <Box
            onClick={() => navigate('/home')}
            sx={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              userSelect: 'none',
            }}
          >
            <VerticalLogo width={140} height={32} />
          </Box>

          {/* Botão de Menu / Drawer */}
          <IconButton
            aria-label="Abrir menu de navegação"
            color="primary"
            onClick={onMenuClick}
            sx={{
              color: 'primary.main',
              p: 1,
              borderRadius: 2,
              '&:hover': {
                backgroundColor: 'rgba(5, 106, 181, 0.08)',
              },
            }}
          >
            <MenuIcon fontSize="medium" />
          </IconButton>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
