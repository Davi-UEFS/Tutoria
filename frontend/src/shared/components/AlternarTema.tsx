import { Box, ButtonBase, Typography } from '@mui/material';
import { useColorScheme } from '@mui/material/styles';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';

interface AlternarTemaProps {
  variante?: 'barra-lateral' | 'cabecalho';
}

export default function AlternarTema({ variante = 'barra-lateral' }: AlternarTemaProps) {
  const noCabecalho = variante === 'cabecalho';
  const { mode, systemMode, setMode } = useColorScheme();
  const escuro = (mode === 'system' ? systemMode : mode) === 'dark';

  if (mode === undefined) return null;

  return (
    <ButtonBase
      role="switch"
      aria-checked={escuro}
      aria-label="Modo escuro"
      disableRipple
      onClick={() => setMode(escuro ? 'light' : 'dark')}
      sx={{
        border: '1px solid',
        borderRadius: '14px',
        flexShrink: 0,
        ...(noCabecalho ? {
          minHeight: 44,
          gap: 1,
          px: 1,
          color: 'text.primary',
          borderColor: 'divider',
          '&:hover': { bgcolor: 'action.hover' },
        } : {
          width: '100%',
          justifyContent: 'space-between',
          gap: 2,
          px: 2,
          py: 1,
          mb: 1.5,
          color: 'inherit',
          borderColor: 'rgba(255, 255, 255, 0.25)',
          '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.12)' },
        }),
        '&.Mui-focusVisible': { outline: '2px solid currentColor', outlineOffset: 3 },
        '&[aria-checked="true"] .tema-indicador': {
          transform: 'translateX(28px)',
          bgcolor: '#D3E6FF',
          color: '#234569',
        },
        '&[aria-checked="true"] .tema-sol': { opacity: 0, transform: 'rotate(45deg) scale(0.6)' },
        '&[aria-checked="true"] .tema-lua': { opacity: 1, transform: 'rotate(0) scale(1)' },
      }}
    >
      <Typography
        component="span"
        sx={{
          display: noCabecalho ? 'none' : 'inline',
          fontSize: '0.9rem',
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        Modo escuro
      </Typography>
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          display: 'flex',
          width: 58,
          height: 30,
          flexShrink: 0,
          p: '2px',
          border: `1px solid ${escuro ? 'rgba(255, 255, 255, 0.4)' : '#B8C6D9'}`,
          borderRadius: '999px',
          bgcolor: escuro ? '#102943' : '#F4F7FB',
        }}
      >
        <Box
          component="span"
          className="tema-indicador"
          sx={{
            position: 'relative',
            width: 24,
            height: 24,
            borderRadius: '50%',
            bgcolor: '#FFF1C6',
            color: '#814600',
            transition: 'transform 260ms ease, background-color 260ms ease, color 260ms ease',
            '& svg': {
              position: 'absolute',
              top: 4,
              left: 4,
              fontSize: 16,
              transition: 'opacity 180ms ease, transform 260ms ease',
            },
            '& .tema-lua': { opacity: 0, transform: 'rotate(-45deg) scale(0.6)' },
            '@media (prefers-reduced-motion: reduce)': {
              transition: 'none',
              '& svg': { transition: 'none' },
            },
          }}
        >
          <LightModeRoundedIcon className="tema-sol" />
          <DarkModeRoundedIcon className="tema-lua" />
        </Box>
      </Box>
    </ButtonBase>
  );
}
