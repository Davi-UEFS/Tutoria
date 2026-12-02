import { Box, Container, Stack, Typography } from '@mui/material';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import { useNavigate } from 'react-router-dom';

import ActionButton from '../components/ActionButton';
import ScrollReveal from '../components/ScrollReveal';
import placeholderImage from '../../../../assets/placeholder.png';

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <Box
      component="section"
      id="inicio"
      sx={{
        backgroundColor: 'var(--tutoria-painel, #FAFAFA)',
        scrollMarginTop: { xs: 56, md: 72 },
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          py: { xs: 5, md: 10 },
        }}
      >
        <ScrollReveal>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={{ xs: 4, md: 8 }}
            alignItems="center"
          >
            <Stack
              spacing={2.5}
              sx={{
                textAlign: { xs: 'center', md: 'left' },
                alignItems: {
                  xs: 'center',
                  md: 'flex-start',
                },
                flex: 1,
              }}
            >
              <Typography
                variant="h3"
                component="h1"
                sx={{
                  lineHeight: 1.25,
                  fontSize: {
                    xs: '1.9rem',
                    sm: '2.3rem',
                    md: '2.75rem',
                  },
                }}
              >
                <Box component="span" sx={{ color: 'primary.main' }}>
                  Aprenda{' '}
                </Box>

                <Box component="span" sx={{ color: 'secondary.main' }}>
                  fazendo.
                </Box>

                <br />

                <Box component="span" sx={{ color: 'primary.main' }}>
                  Transforme o{' '}
                </Box>

                <Box component="span" sx={{ color: 'secondary.main' }}>
                  futuro.
                </Box>
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: 'text.secondary',
                  maxWidth: 460,
                }}
              >
                Tutoria é a plataforma que gerencia seu PBL para você
                desenvolver habilidades e criar projetos reais com total
                acompanhamento e colaboração.
              </Typography>

              <ActionButton
                label="Comece agora"
                onClick={() => navigate('/login')}
              />
            </Stack>

            <Box
              sx={{
                flex: 1,
                width: '100%',
              }}
            >
              <HeroIllustration imageSrc={placeholderImage} />
            </Box>
          </Stack>
        </ScrollReveal>
      </Container>
    </Box>
  );
};

const HeroIllustration = ({
  imageSrc,
}: {
  imageSrc?: string;
}) => {
  return (
    <Box
      sx={{
        width: {
          xs: '100%',
          md: '120%',
        },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        ml: {
          xs: 0,
          md: '-8%',
        },
      }}
    >
      {imageSrc ? (
        <Box
          component="img"
          src={imageSrc}
          alt="Ilustração Tutoria"
          sx={{
            width: {
              xs: '100%',
              md: '105%',
            },
            height: {
              xs: '100%',
              md: '105%',
            },
            objectFit: 'cover',

            animation:
              'heroFloat 4s ease-in-out infinite',

            '@keyframes heroFloat': {
              '0%': {
                transform: 'translateY(0)',
              },
              '50%': {
                transform: 'translateY(-18px)',
              },
              '100%': {
                transform: 'translateY(0)',
              },
            },
          }}
        />
      ) : (
        <Stack
          alignItems="center"
          spacing={1}
          sx={{
            color: 'grey.500',
          }}
        >
          <ImageOutlinedIcon
            sx={{
              fontSize: {
                xs: 40,
                md: 56,
              },
            }}
          />

          <Typography variant="caption">
            Ilustração Tutoria
          </Typography>
        </Stack>
      )}
    </Box>
  );
};

export default HeroSection;