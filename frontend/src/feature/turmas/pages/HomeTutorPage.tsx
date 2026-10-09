import React from 'react';
import { Box, Typography, Button, Grid, Paper } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { TurmaCardComponent } from '../components/TurmaCardComponent';
import type { Turma } from '../components/TurmaCardComponent';
import { CriarTurmaCard } from '../components/CriarTurmaCard';

// Imagem do mascote (jacaré) - substitua pelo caminho correto do seu projeto
import MascotImage from '../../../assets/placeholder.png';

export const HomeTutorPage: React.FC = () => {
  // Exemplo de estado vazio
  const turmas: Turma[] = [
    {
      id: '1',
      nome: 'Turma 1',
      tutor: 'Paulo',
      problema: 'Problema 1',
      status: 'Ativa'
    },
    {
      id: '2',
      nome: 'Turma 2',
      tutor: 'Paulo',
      problema: 'Problema 2',
      status: 'Finalizado'
    }
  ];

  const nomeProfessor = 'Paulo';

  const handleCriarTurma = () => {
    // Lógica para navegação ou modal de criação de turma
  };

  const handleVerSala = (id: string) => {
    // Lógica para abrir a sala
  };

  const turmasAtivasCount = turmas.filter((t) => t.status === 'Ativa').length;

  return (
    <>
      {turmas.length === 0 ? (
        /* ================= ESTADO SEM TURMAS ================= */
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'calc(100vh - 140px)', // Ajusta a altura útil para centralizar verticalmente na tela
            width: '100%',
          }}
        >
          <Grid
            container
            spacing={4}
            sx={{
              alignItems: 'center',
              justifyContent: 'center',
              maxWidth: '1000px', // Evita que o conteúdo se espalhe demasiado em ecrãs muito largos
              mx: 'auto',
            }}
          >
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', justifyContent: 'center' }}>
              <Box
                component="img"
                src={MascotImage}
                alt="Mascote Tutoria"
                sx={{ maxWidth: '80%', height: 'auto' }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="h3" sx={{ color: '#0066B3', mb: 2, fontWeight: 'bold' }}>
                Boas-vindas, <Box component="span" sx={{ color: '#FF5722' }}>{nomeProfessor}!</Box>
              </Typography>

              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Você ainda não gerencia nenhuma sala acadêmica no momento. Inicie seu primeiro ciclo PBL criando uma sala agora mesmo:
              </Typography>

              <Button
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                onClick={handleCriarTurma}
                sx={{
                  backgroundColor: '#0066B3',
                  textTransform: 'none',
                  borderRadius: 2,
                  px: 3,
                  py: 1.2,
                  fontWeight: 'bold',
                  mb: 4,
                }}
              >
                Criar nova sala
              </Button>

              <Paper
                variant="outlined"
                sx={{ p: 2.5, borderRadius: 3, borderColor: '#E0E0E0', display: 'flex', gap: 2 }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    backgroundColor: '#0066B3',
                    flexShrink: 0,
                  }}
                />
                <Box>
                  <Typography variant="subtitle2" sx={{ color: '#1B2A4A', fontWeight: 'bold' }}>
                    Acompanhe cada turma PBL
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Visualize o progresso das entregas, notas e sprints ativas da sua disciplina de maneira interativa.
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      ) : (
        /* ================= ESTADO COM TURMAS ================= */
        <Box>
          {/* Banner Superior */}
          <Paper
            elevation={0}
            sx={{
              backgroundColor: '#0066B3',
              color: '#FFFFFF',
              p: 4,
              borderRadius: 3,
              mb: 4,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Box>
              <Typography variant="h4" sx={{ mb: 1, fontWeight: 'bold' }}>
                Boas-vindas, <Box component="span" sx={{ color: '#FF5722' }}>{nomeProfessor}!</Box>
              </Typography>
              <Typography variant="body1" sx={{ opacity: 0.9 }}>
                Gerencie suas turmas de Aprendizagem Baseada em Problemas (PBL) e acompanhe o progresso de cada grupo.
              </Typography>
            </Box>

            {/* Indicador de Turmas Ativas */}
            <Paper
              elevation={0}
              sx={{
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                color: '#FFFFFF',
                px: 3,
                py: 1.5,
                borderRadius: 2,
                textAlign: 'center',
                minWidth: 100,
              }}
            >
              <Typography sx={{ fontWeight: 'bold' }} variant="h4">
                {String(turmasAtivasCount).padStart(2, '0')}
              </Typography>
              <Typography variant="caption" sx={{ textTransform: 'uppercase', fontSize: 10 }}>
                Turmas Ativas
              </Typography>
            </Paper>
          </Paper>

          {/* Título da Seção */}
          <Typography sx={{ color: '#1B2A4A', mb: 3, fontWeight: 'bold' }} variant="h5">
            Minhas Turmas
          </Typography>

          {/* Grid de Turmas */}
          <Grid container spacing={3}>
            {turmas.map((turma) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={turma.id}>
                <TurmaCardComponent turma={turma} onVerSala={handleVerSala} />
              </Grid>
            ))}

            {/* Card de Adição */}
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <CriarTurmaCard onCriar={handleCriarTurma} />
            </Grid>
          </Grid>
        </Box>
      )}
    </>
  );
};