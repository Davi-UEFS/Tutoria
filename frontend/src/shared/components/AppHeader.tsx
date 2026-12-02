import { AppBar, Toolbar, IconButton, Box, Container, Avatar } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import VerticalLogo from './VerticalLogo';

export interface AppHeaderProps {
  onMenuClick?: () => void;
  userName?: string;
  userAvatarUrl?: string;
  homePath?: string;
}

/**
 * Header reutilizável para páginas autenticadas/internas da aplicação.
 * Distinto do PageHeader da Landing Page (que possui botões institucionais).
 */

export default function AppHeader({
  onMenuClick,
  userName = 'Usuário',
  userAvatarUrl,
  homePath = '/aluno/turmas',
}: AppHeaderProps) {

  const navigate = useNavigate();

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
        color: 'inherit',
        borderBottom: '1px solid var(--tutoria-borda, #EEF2F6)',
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
            onClick={() => navigate(homePath)}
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
                backgroundColor: 'var(--tutoria-fundo-info, rgba(5, 106, 181, 0.08))',
              },
            }}
          >
            <Avatar
              src={userAvatarUrl}
              alt={userName}
              sx={{
                width: 42,
                height: 42,
                border: '2px solid var(--tutoria-link, #0066B3)',
                bgcolor: '#BDBDBD',
              }}
            />
          </IconButton>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
