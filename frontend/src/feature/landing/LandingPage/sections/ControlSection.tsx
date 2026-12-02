import { Box, Container, Stack, Typography } from '@mui/material';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';

import FeatureCard, { type FeatureCardProps } from '../components/FeatureCard';
import ScrollReveal from '../components/ScrollReveal';
import { sectionSpacing } from '../styles';

const features: FeatureCardProps[] = [
  {
    icon: <MenuBookOutlinedIcon />,
    title: 'Acompanhe cada turma',
    description:
      'Visualize a progresso de tarefas, atividades estruturadas e entregas acadêmicas em tempo real.',
    iconBackgroundColor: 'primary.main',
    titleColor: 'primary.main',
  },
  {
    icon: <GroupsOutlinedIcon />,
    title: 'Trabalho colaborativo',
    description:
      'Facilite a interação dos grupos na resolução dos problemas do ciclo acadêmico.',
    iconBackgroundColor: 'secondary.main',
    titleColor: 'secondary.main',
  },
  {
    icon: <RocketLaunchOutlinedIcon />,
    title: 'Seu potencial, nosso propósito',
    description:
      'Mais que uma plataforma, somos a ferramenta de aceleração para a sua formação profissional de sucesso.',
    variant: 'highlight',
  },
];

const ControlSection = () => {
  return (
    <Box
      component="section"
      id="controle"
      sx={{
        ...sectionSpacing,
        backgroundColor: 'background.default',
        scrollMarginTop: { xs: 56, md: 72 },
        overflow: 'hidden',
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          mx: 'auto',
          width: '100%',
          textAlign: 'center',
        }}
      >
        {/* CABEÇALHO */}
        <ScrollReveal>
          <Stack
            spacing={1}
            sx={{
              width: '100%',
              mb: { xs: 4, md: 6 },
            }}
          >
            <Typography
              variant="h4"
              sx={{
                width: '100%',
                fontWeight: 700,
                textAlign: 'center',
              }}
            >
              <Box component="span" sx={{ color: 'primary.main' }}>
                Tenha total{' '}
              </Box>

              <Box component="span" sx={{ color: 'secondary.main' }}>
                controle{' '}
              </Box>

              <Box component="span" sx={{ color: 'primary.main' }}>
                do seu PBL.
              </Box>
            </Typography>

            <Box
              sx={{
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <Typography
                variant="body1"
                sx={{
                  color: 'text.secondary',
                  textAlign: 'center',
                  width: '100%',
                  maxWidth: 560,
                  display: { xs: 'none', md: 'block' },
                }}
              >
                Gerenciamento prático e centralizado para estudantes e tutores
                acadêmicos.
              </Typography>
            </Box>
          </Stack>
        </ScrollReveal>

        {/* CARDS */}
        <Box
          sx={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: 'repeat(3, minmax(0, 1fr))',
            },
            gap: 3,
            alignItems: 'stretch',
          }}
        >
          {features.map((feature, index) => (
            <ScrollReveal
              key={feature.title}
              delayMs={index * 100}
              sx={{
                width: '100%',
                minWidth: 0,
                display: 'flex',
              }}
            >
              <FeatureCard {...feature} />
            </ScrollReveal>
          ))}
        </Box>
      </Container>
    </Box>
  );
};

export default ControlSection;