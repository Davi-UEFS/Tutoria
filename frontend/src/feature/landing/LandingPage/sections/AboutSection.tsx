import { Box, Container, Stack, Typography } from '@mui/material';
import Logo from '../../../../shared/components/VerticalLogo';
import ScrollReveal from '../components/ScrollReveal';
import { sectionSpacing } from '../styles';

const AboutSection = () => {
  return (
    <Box
      component="section"
      id="sobre"
      sx={{
        ...sectionSpacing,
        backgroundColor: 'background.default',
        scrollMarginTop: { xs: 56, md: 72 },
      }}
    >
      <Container maxWidth="md">
        <ScrollReveal>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              textAlign: 'center',
              mb: { xs: 4, md: 5 },
            }}
          >
            <Box component="span" sx={{ color: 'primary.main' }}>
              Sobre{' '}
            </Box>

            <Box component="span" sx={{ color: 'secondary.main' }}>
              nós.
            </Box>
          </Typography>
        </ScrollReveal>

        <ScrollReveal>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={{ xs: 3, md: 4 }}
            alignItems={{ xs: 'center', md: 'flex-start' }}
          >
            <Box
              sx={{
                flexShrink: 0,
              }}
            >
              <Logo width={64} height={64} />
            </Box>

            <Typography
              variant="body1"
              sx={{
                color: 'text.secondary',
                textAlign: { xs: 'center', md: 'left' },
              }}
            >
              Somos uma{' '}
              <Box
                component="strong"
                sx={{
                  color: 'text.primary',
                  fontWeight: 700,
                }}
              >
                plataforma
              </Box>{' '}
              desenvolvida para{' '}
              <Box
                component="strong"
                sx={{
                  color: 'text.primary',
                  fontWeight: 700,
                }}
              >
                gerenciar
              </Box>{' '}
              sessões de PBL (Problem-Based Learning), oferecendo ferramentas
              que apoiam tanto{' '}
              <Box
                component="strong"
                sx={{
                  color: 'text.primary',
                  fontWeight: 700,
                }}
              >
                tutores
              </Box>{' '}
              quanto{' '}
              <Box
                component="strong"
                sx={{
                  color: 'text.primary',
                  fontWeight: 700,
                }}
              >
                alunos
              </Box>{' '}
              em cada etapa do{' '}
              <Box
                component="strong"
                sx={{
                  color: 'text.primary',
                  fontWeight: 700,
                }}
              >
                processo de aprendizagem
              </Box>
              .
            </Typography>
          </Stack>
        </ScrollReveal>
      </Container>
    </Box>
  );
};

export default AboutSection;