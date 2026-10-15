import { Box, IconButton, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';

type AppScreenHeaderProps = {
  title: string;
  onBack?: () => void;
  sx?: SxProps<Theme>;
};

/**
 * Cabeçalho padrão de tela, com seta de voltar e título.
 * Usado no topo de telas de formulário/fluxo (ex: "Criar conta", "Nova sala", etc.).
 *
 * Por padrão, a seta chama history.back(); passe `onBack` para
 * customizar (ex: navegação de uma rota específica com react-router).
 *
 * Exemplo:
 * <AppScreenHeader title="Criar conta" />
 * <AppScreenHeader title="Nova sala" onBack={() => navigate('/turmas')} />
 */
export default function AppScreenHeader({
  title,
  onBack,
  sx,
}: AppScreenHeaderProps) {
  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 0,
        py: 2.5,
        backgroundColor: 'common.white',
        marginLeft: -1,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        ...sx,
      }}
    >
      <IconButton
        onClick={handleBack}
        aria-label="Voltar"
        sx={{ color: 'primary.main', p: 0.5, width: 50, height: 50, '&:hover': { backgroundColor: 'primary.secondary' } }}
      >
        <ArrowBackRoundedIcon fontSize="large" />
      </IconButton>

      <Typography
      //  variant="h5"
      //   sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1, fontFamily: 'Poppins, sans-serif', fontSize: 30 }}
        variant="h4" sx={{ fontWeight: 800, color: 'primary.main', mb: 0, lineHeight: 1, fontFamily: 'Poppins, sans-serif'}}
      >
        {title}
      </Typography>
    </Box>
  );
}