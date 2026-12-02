import { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Button,
  IconButton,
  Stack,
  Box,
} from '@mui/material';

import MenuIcon from '@mui/icons-material/Menu';

import { useNavigate } from 'react-router-dom';

import AlternarTema from '../../../../shared/components/AlternarTema';
import Logo from '../../../../shared/components/VerticalLogo';
import ActionButton from './ActionButton';
import NavDrawer from './NavDrawer';

const PageHeader = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = useNavigate();

  const handleLogoClick = () => {
    navigate('/');
  };

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          backgroundColor: 'background.default',
          color: 'inherit',
          borderBottom: '1px solid',
          borderColor: 'var(--tutoria-borda, #F5F5F5)',
          zIndex: (theme) => theme.zIndex.appBar,
        }}
      >
        <Toolbar
          sx={{
            justifyContent: 'space-between',
            px: {
              xs: 2,
              sm: 3,
              md: 6,
            },
            py: 1.5,
            minHeight: {
              xs: 56,
              md: 72,
            },
          }}
        >
          {/* LOGO */}
          <Box
            component="button"
            type="button"
            onClick={handleLogoClick}
            aria-label="Ir para a página inicial"
            sx={{
              display: 'flex',
              alignItems: 'center',
              padding: 0,
              margin: 0,
              border: 0,
              background: 'none',
              cursor: 'pointer',
              '& img': { width: { xs: 144, sm: 180 } },
            }}
          >
            <Logo
              width={180}
              height={39}
              className="header-logo"
            />
          </Box>

          {/* AÇÕES */}
          <Stack
            direction="row"
            spacing={{ xs: 1, sm: 2 }}
            alignItems="center"
          >
            {/* BOTÕES DESKTOP */}
            <AlternarTema variante="cabecalho" />

            <Stack
              direction="row"
              spacing={2}
              alignItems="center"
              sx={{
                display: {
                  xs: 'none',
                  md: 'flex',
                },
              }}
            >
              <Button
                variant="outlined"
                color="primary"
                sx={{
                  borderRadius: 999,
                  px: 3,
                }}
                onClick={() => navigate('/login')}
              >
                Entrar
              </Button>

              <ActionButton
                label="Comece agora"
                onClick={() => navigate('/cadastro')}
              />
            </Stack>

            {/* MENU */}
            <IconButton
              aria-label="Abrir menu"
              color="primary"
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon />
            </IconButton>
          </Stack>
        </Toolbar>
      </AppBar>

      {/* Espaço reservado para o header fixo */}
      <Toolbar
        sx={{
          minHeight: {
            xs: 56,
            md: 72,
          },
        }}
      />

      {/* SIDEBAR */}
      <NavDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />
    </>
  );
};

export default PageHeader;

