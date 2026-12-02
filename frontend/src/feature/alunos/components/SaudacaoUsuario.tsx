import { Box, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';

export interface SaudacaoUsuarioProps {
  nome?: string;
  align?: 'left' | 'center' | 'right';
  sx?: SxProps<Theme>;
}

/**
 * Componente de saudação ao aluno:
 * "Boas-vindas, {nome}!" com cores da identidade visual (azul e laranja).
 */
export default function SaudacaoUsuario({
  nome = 'João',
  align = 'left',
  sx,
}: SaudacaoUsuarioProps) {
  // Pega apenas o primeiro nome caso receba nome completo
  const primeiroNome = nome.trim().split(' ')[0] || 'João';

  return (
    <Box data-tutorial="aluno-boas-vindas" sx={{ textAlign: align, ...sx }}>
      <Typography
        variant="h1"
        component="h1"
        sx={{
          fontSize: { xs: '1.9rem', sm: '2.4rem', md: '2.8rem' },
          fontWeight: 800,
          fontFamily: 'Poppins, sans-serif',
          lineHeight: 1.2,
          letterSpacing: '-0.5px',
        }}
      >
        <Box component="span" sx={{ color: 'var(--tutoria-link, #056AB5)' }}>
          Boas-vindas,{' '}
        </Box>
        <Box component="span" sx={{ color: 'var(--tutoria-destaque, #FC5020)' }}>
          {primeiroNome}!
        </Box>
      </Typography>
    </Box>
  );
}
