import { Box, Stack, Typography } from '@mui/material';

interface LogoProps {
  /** Tamanho (em px) do ícone/marca. */
  size?: number;
  /** "horizontal": ícone ao lado do texto (usado no header).
   *  "stacked": ícone acima do texto (usado na seção "Sobre nós"). */
  layout?: 'horizontal' | 'stacked';
}

/**
 * Marca da Tutoria. O ícone é um placeholder geométrico simples — a arte final
 * (mascote jacaré) deve substituir o bloco `mark` abaixo quando disponível.
 */
const Logo = ({ size = 32, layout = 'horizontal' }: LogoProps) => {
  const mark = (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: '30%',
        backgroundColor: 'primary.main',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '45%',
          backgroundColor: 'secondary.main',
        }}
      />
    </Box>
  );

  const wordmark = (
    <Typography sx={{ fontWeight: 700, fontSize: size * 0.5, lineHeight: 1, whiteSpace: 'nowrap' }}>
      <Box component="span" sx={{ color: 'primary.main' }}>
        tutor
      </Box>
      <Box component="span" sx={{ color: 'secondary.main' }}>
        ia
      </Box>
    </Typography>
  );

  if (layout === 'stacked') {
    return (
      <Stack alignItems="center" spacing={0.75}>
        {mark}
        {wordmark}
      </Stack>
    );
  }

  return (
    <Stack direction="row" alignItems="center" spacing={1}>
      {mark}
      {wordmark}
    </Stack>
  );
};

export default Logo;
