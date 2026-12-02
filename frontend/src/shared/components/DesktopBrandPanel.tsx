import { Box, Typography } from '@mui/material';
import VerticalLogo from './VerticalLogoNegativa';

type DesktopBrandPanelProps = {
  title?: string;
  description?: string;
  copyright?: string;
};

export default function DesktopBrandPanel({
  title = 'Desenvolva habilidades resolvendo problemas reais.',
  description = 'A plataforma de gerenciamento PBL preferida pelas melhores instituições acadêmicas.',
  copyright = `© ${new Date().getFullYear()} Tutoria. Todos os direitos reservados.`,
}: DesktopBrandPanelProps) {
  return (
    <Box
      sx={{
        display: 'none',
        '@media (min-width: 900px)': {
          display: 'flex',
          flex: '0 0 50%',
          height: '100%',
          boxSizing: 'border-box',
          flexDirection: 'column',
          justifyContent: 'space-between',
          bgcolor: 'var(--tutoria-menu-inicio, #056AB5)',
          color: '#fff',
          px: { md: 7, lg: 10 },
          py: { md: 6, lg: 7 },
        },
      }}
    >
      <Box
        component="span"
        sx={{
          display: 'block',
          width: 265,
          height: 57,
        }}
      >
        <VerticalLogo width={265} height={57} />
      </Box>

      <Box sx={{ maxWidth: 590 }}>
        <Typography
          component="h1"
          sx={{
            color: '#fff',
            fontSize: { md: 32, lg: 38 },
            fontWeight: 800,
            lineHeight: 1.15,
            mb: 2,
          }}
        >
          {title}
        </Typography>
        <Typography sx={{ color: '#fff', fontSize: 16, lineHeight: 1.45 }}>
          {description}
        </Typography>
      </Box>

      <Typography sx={{ color: 'rgba(255,255,255,0.82)', fontSize: 12 }}>
        {copyright}
      </Typography>
    </Box>
  );
}
