import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import CustomInput from '../../../shared/components/CustomInput';
import VerticalLogo from '../../../shared/components/VerticalLogo';
import { authService } from '../../../shared/services/authService';

export default function RecuperarSenhaPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    if (!email.trim()) {
      setErrorMessage('E-mail é obrigatório.');
      return;
    }

    if (!email.includes('@') || !email.includes('.')) {
      setErrorMessage('Digite um e-mail válido.');
      return;
    }

    try {
      setLoading(true);
      await authService.solicitarRecuperacao({
        email: email.trim(),
      });

      sessionStorage.setItem('recuperacaoEmail', email.trim());

      navigate('/redefinir-senha');
    } catch {
      setErrorMessage('Não foi possível solicitar a recuperação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        display: 'grid',
        minHeight: '100vh',
        placeItems: 'center',
        padding: '20px',
        backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
        fontFamily: 'Poppins, sans-serif',
      }}
    >
      <section
        style={{
          width: '100%',
          maxWidth: '360px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            width: '100%',
            justifyContent: 'flex-start',
          }}
        >
          <AppScreenHeader
            title=""
            onBack={() => navigate(-1)}
            sx={{
              py: 0,
              ml: 0,
            }}
          />
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            width: '100%',
          }}
        >
          <VerticalLogo className="logo" height={53} width={247} />
          <Typography
            variant="h6"
            component="h1"
            sx={{
              fontWeight: 700,
              fontFamily: "'Poppins', sans-serif",
              fontSize: '20px',
              mt: 2,
              color: 'text.primary',
            }}
          >
            Recuperação de senha
          </Typography>
          <Typography
            sx={{
              fontSize: '13px',
              color: 'text.secondary',
              fontFamily: "'Poppins', sans-serif",
              mt: 0.5,
              maxWidth: '300px',
            }}
          >
            Informe seu e-mail para enviarmos as instruções e o código de recuperação.
          </Typography>
        </Box>

        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit}
          sx={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <CustomInput
            variantType="email"
            question="E-mail:"
            placeholder="nome@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxWidth="100%"
          />

          {errorMessage && (
            <Alert
              severity="error"
              sx={{
                borderRadius: '8px',
                fontSize: '13px',
                fontFamily: "'Poppins', sans-serif",
                py: 0.5,
              }}
            >
              {errorMessage}
            </Alert>
          )}

          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={loading}
            disableElevation
            sx={{
              width: '100%',
              height: '44px',
              borderRadius: '8px',
              fontFamily: "'Poppins', sans-serif",
              fontSize: '14px',
              fontWeight: 600,
              textTransform: 'none',
              mt: 1,
            }}
          >
            {loading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              'Solicitar redefinição'
            )}
          </Button>

          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 0.5 }}>
            <Button
              variant="text"
              onClick={() => navigate('/login')}
              sx={{
                color: 'text.secondary',
                fontFamily: "'Poppins', sans-serif",
                fontSize: '13px',
                textTransform: 'none',
                fontWeight: 500,
                '&:hover': {
                  color: 'primary.main',
                  backgroundColor: 'transparent',
                },
              }}
            >
              Lembrou a senha?{' '}
              <Box
                component="span"
                sx={{ color: 'primary.main', fontWeight: 600, ml: 0.5 }}
              >
                Voltar ao login
              </Box>
            </Button>
          </Box>
        </Box>
      </section>
    </main>
  );
}