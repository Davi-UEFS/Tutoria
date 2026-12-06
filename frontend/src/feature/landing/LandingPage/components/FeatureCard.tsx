import type { ReactNode } from 'react';
import { Box, Card, Stack, Typography } from '@mui/material';

export interface FeatureCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  /** "highlight" é o card azul de destaque ("Seu potencial, nosso propósito"). */
  variant?: 'default' | 'highlight';
  iconBackgroundColor?: string;
  titleColor?: string;
}

const FeatureCard = ({
  icon,
  title,
  description,
  variant = 'default',
  iconBackgroundColor = 'primary.main',
  titleColor = 'primary.main',
}: FeatureCardProps) => {
  const isHighlight = variant === 'highlight';

  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        p: { xs: 3, md: 3.5 },
        border: isHighlight ? 'none' : '1px solid',
        borderColor: 'var(--tutoria-borda, #EEEEEE)',
        backgroundColor: isHighlight ? 'var(--tutoria-botao-primario, #056AB5)' : 'background.paper',
      }}
    >
      <Stack spacing={2}>
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isHighlight ? 'rgba(255,255,255,0.16)' : iconBackgroundColor,
            color: '#fff',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>

        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isHighlight ? 'common.white' : titleColor }}>
          {title}
        </Typography>

        <Typography variant="body2" sx={{ color: isHighlight ? 'rgba(255,255,255,0.85)' : 'text.secondary' }}>
          {description}
        </Typography>
      </Stack>
    </Card>
  );
};

export default FeatureCard;
