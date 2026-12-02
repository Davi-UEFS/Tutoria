import {
  AppBar,
  Toolbar,
  Button,
  Box,
} from '@mui/material';

import { useNavigate } from 'react-router-dom';

import Logo from '../../../shared/components/VerticalLogo';

const PageHeaderCadastro = () => {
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
            }}
          >
            <Logo
              width={180}
              height={39}
              className="header-logo"
            />
          </Box>

          <Button
            variant="outlined"
            color="primary"
            sx={{
              borderRadius: 999,
              px: 3,
              fontSize: { xs: 13, sm: 14 },
              marginLeft: 2,
            }}
            onClick={() => navigate('/login')}
          >
            Já tenho uma conta
          </Button>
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

    </>
  );
};

export default PageHeaderCadastro;
