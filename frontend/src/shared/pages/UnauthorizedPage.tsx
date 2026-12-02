// src/shared/pages/UnauthorizedPage.tsx
import React from 'react';
import { Box, Typography, Button, Container, Paper } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useNavigate } from 'react-router-dom';

export const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate();

  // Lê o usuário do localStorage para saber para qual home voltar
  const rawUser = localStorage.getItem('@user');
  const user = rawUser ? JSON.parse(rawUser) : null;
  const isTutor = user?.tipo === 'TUTOR' || user?.papel === 'tutor' || user?.tipo === 'PROFESSOR';
  const homePath = isTutor ? '/home-tutor' : '/home';

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper
        elevation={0}
        sx={{
          p: 5,
          textAlign: 'center',
          borderRadius: 4,
          border: '1px solid var(--tutoria-borda, #E0E0E0)',
          backgroundColor: 'background.paper',
        }}
      >
        <Box
          sx={{
            width: 70,
            height: 70,
            borderRadius: '50%',
            backgroundColor: 'var(--tutoria-fundo-erro, #FEE2E2)',
            color: 'var(--tutoria-texto-erro, #B91C1C)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mx: 'auto',
            mb: 3,
          }}
        >
          <LockOutlinedIcon sx={{ fontSize: 36 }} />
        </Box>

        <Typography variant="h4" sx={{ fontWeight: 800, color: 'var(--tutoria-texto, #1B2A4A)', mb: 1.5 }}>
          Acesso Não Autorizado
        </Typography>

        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          Você não possui permissão para acessar esta área. Voce não possui acesso a esta funcionalidade.
        </Typography>

        <Button
          variant="contained"
          onClick={() => navigate(homePath)}
          sx={{
            backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
            color: '#FFFFFF',
            textTransform: 'none',
            borderRadius: 2,
            px: 4,
            py: 1.2,
            fontWeight: 700,
          }}
        >
          Voltar para a Página Inicial
        </Button>
      </Paper>
    </Container>
  );
};