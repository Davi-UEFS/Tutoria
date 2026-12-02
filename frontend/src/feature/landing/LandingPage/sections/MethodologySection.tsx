import { Box, Container, Typography } from '@mui/material';
import MethodologyDiagram from '../components/MethodologyDiagram';
import ScrollReveal from '../components/ScrollReveal';
import { sectionSpacing } from '../styles';

const MethodologySection = () => {
  return (
    <Box
      component="section"
      id="metodologia"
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
          width: '100%',
          mx: 'auto',
          px: { xs: 2, sm: 3, md: 4 },
        }}
      >
        {/* CABEÇALHO DA SEÇÃO */}
        <ScrollReveal>
          <Box
            sx={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            {/* TÍTULO */}
            <Typography
              variant="h4"
              sx={{
                width: '100%',
                maxWidth: 800,
                mx: 'auto',
                fontWeight: 700,
                textAlign: 'center',
              }}
            >
              <Box component="span" sx={{ color: 'primary.main' }}>
                O que é metodologia{' '}
              </Box>

              <Box component="span" sx={{ color: 'secondary.main' }}>
                PBL?
              </Box>
            </Typography>

            {/* DESCRIÇÃO */}
            <Typography
              variant="body1"
              sx={{
                width: '100%',
                maxWidth: 640,
                mx: 'auto',
                mt: 2,
                color: 'text.secondary',
                textAlign: 'center',
              }}
            >
              PBL significa Problem-Based Learning (ou Project-Based Learning),
              traduzido como Aprendizagem Baseada em Problemas ou em projetos.
              Trata-se de uma metodologia ativa de ensino em que o aluno é o
              protagonista do próprio aprendizado.
            </Typography>
          </Box>
        </ScrollReveal>

        {/* DIAGRAMA */}
        <ScrollReveal
          sx={{
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            mt: { xs: 5, md: 9 },
            mb: { xs: 2, md: 4 },
          }}
        >
          <MethodologyDiagram />
        </ScrollReveal>
      </Container>
    </Box>
  );
};

export default MethodologySection;