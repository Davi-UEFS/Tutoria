import React, { useState } from 'react';
import { Box, Typography, Button, Grid, Paper, CircularProgress, Alert, Switch, FormControlLabel } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { TurmaCardComponent } from '../components/TurmaCardComponent';
import type { Turma } from '../components/TurmaCardComponent';
import { CriarTurmaCard } from '../components/CriarTurmaCard';
import { useNavigate } from 'react-router-dom';
import { useMinhasTurmas } from '../../../shared/hooks/query/useMinhasTurmas';
import type { TurmaResponseDTO } from '../../../shared/services/turmaService';

// Imagem do mascote (jacaré) - substitua pelo caminho correto do seu projeto
import MascotImage from '../../../assets/placeholder.png';
import PaginationComponent from '../../../shared/components/PaginationComponent';

export const HomeTutorPage: React.FC = () => {
  const navigate = useNavigate();

  // Estados de dados da API
  
  const [paginaAtual, setPaginaAtual] = useState<number>(0);
  const [tamanhoPagina] = useState<number>(8);

  // Controle de exibição das turmas inativas
  const [incluirInativas, setIncluirInativas] = useState(true);


  const { data: turmasData, isLoading: loading, error } = useMinhasTurmas('meuPerfil', incluirInativas, paginaAtual, tamanhoPagina);

  const { data: turmasAtivasData, isLoading: loadingAtivas } = useMinhasTurmas('meuPerfil', false, 0, 1);
  const { data: todasTurmasData, isLoading: loadingTodas } = useMinhasTurmas('meuPerfil', true, 0, 1);

  const totalPaginas = turmasData?.totalPages ?? 0;
  const totalTurmas = turmasData?.totalElements ?? 0;

  const totalGeral = todasTurmasData?.totalElements ?? 0;
  const totalTurmasAtivas = turmasAtivasData?.totalElements ?? 0;
  const totalTurmasInativas = totalGeral - totalTurmasAtivas;

  const mostrarSwitch =
        !loadingTodas &&
        !loadingAtivas &&
        totalTurmasAtivas > 0 &&
        totalTurmasInativas > 0;

  const turmas = turmasData?.content.map((dto: TurmaResponseDTO): Turma => ({
    id: dto.id,
    nome: dto.nome,
    tutor: dto.professorNome,
    disciplina: dto.nomeDisciplina || 'Geral',
    status: dto.ativa ? 'Ativa' : 'Finalizado',
  }));

  // Nome do professor vindo do usuário logado (pode adaptar para pegar de localStorage/Context)
  const extractName = () => {
    const rawUser = localStorage.getItem('@user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      return parsed.nome;
    }
  }

  const handleCriarTurma = () => {
    navigate('/turmas/criar');
  };

  const handleVerSala = (id: string) => {
    navigate(`/turmas/${id}`);
  };

  const turmasAtivasCount = totalTurmas;


  // Estado de Carregamento
  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '60vh',
        }}
      >
        <CircularProgress size={48} sx={{ color: 'var(--tutoria-link, #0066B3)' }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        minWidth: 0,
        px: { xs: 2, sm: 0 },
        pb: { xs: 8, sm: 4 },
        boxSizing: 'border-box',
      }}
    >
      {/* Alerta em caso de erro no backend */}
      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error.message || 'Ocorreu um erro ao carregar suas turmas. Por favor, tente novamente mais tarde.'}
        </Alert>
      )}

      {turmas?.length === 0 ? (
        /* ================= ESTADO SEM TURMAS ================= */
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: { xs: 'auto', sm: 'calc(100vh - 140px)' },
            width: '100%',
            boxSizing: 'border-box',
            py: { xs: 3, sm: 0 },
          }}
        >


          <Grid
            container
            spacing={{ xs: 2, sm: 4 }}
            sx={{
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              maxWidth: '1000px',
              mx: 'auto',
            }}
          >
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex', justifyContent: 'center' }}>
              <Box
                component="img"
                src={MascotImage}
                alt="Mascote Tutoria"
                sx={{ maxWidth: { xs: '65%', sm: '80%' }, height: 'auto' }}
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Typography
                data-tutorial="tutor-boas-vindas"
                variant="h3"
                sx={{
                  color: 'var(--tutoria-link, #0066B3)',
                  mb: 2,
                  fontWeight: 'bold',
                  fontSize: { xs: '1.5rem', sm: '2.5rem' },
                  lineHeight: 1.2,
                }}
              >
                Boas-vindas, <Box component="span" sx={{ color: 'var(--tutoria-destaque, #FF5722)' }}>{extractName()}!</Box>
              </Typography>

              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Você ainda não gerencia nenhuma sala acadêmica no momento. Inicie seu primeiro ciclo PBL criando uma sala agora mesmo:
              </Typography>

              <Button
                data-tutorial="tutor-criar-turma"
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                onClick={handleCriarTurma}
                sx={{
                  color: '#FFFFFF',
                  backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                  textTransform: 'none',
                  borderRadius: 2,
                  px: 3,
                  py: 1.2,
                  fontWeight: 'bold',
                  mb: { xs: 4, sm: 0 },
                  width: { xs: '100%', sm: 'auto' },
                }}
              >
                Criar nova sala
              </Button>

              <Paper
                data-tutorial="tutor-minhas-turmas"
                variant="outlined"
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 3,
                  borderColor: 'var(--tutoria-borda, #E0E0E0)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: { xs: 1.5, sm: 2 },
                  textAlign: 'left',
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                    flexShrink: 0,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ color: 'var(--tutoria-texto, #1B2A4A)', fontWeight: 'bold' }}>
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
              backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
              color: '#FFFFFF',
              p: { xs: 2, sm: 3, md: 4 },
              borderRadius: 3,
              mb: { xs: 3, sm: 4 },
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              gap: { xs: 2, sm: 3 },
            }}
          >
            <Box>
              <Typography
                data-tutorial="tutor-boas-vindas"
                variant="h4"
                sx={{
                  mb: 1,
                  fontWeight: 'bold',
                  fontSize: { xs: '1.75rem', sm: '2.125rem' },
                  lineHeight: 1.2,
                }}
              >
                Boas-vindas, <Box component="span" sx={{ color: 'var(--tutoria-destaque, #FF5722)' }}>{extractName()}!</Box>
              </Typography>
              <Typography variant="body1" sx={{ opacity: 0.9, display: { xs: 'none', sm: 'block' } }}>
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
                alignSelf: { xs: 'flex-start', sm: 'auto' },
              }}
            >
              <Typography sx={{ fontWeight: 'bold' }} variant="h4">
                {String(turmasAtivasCount).padStart(2, '0')}
              </Typography>
                <Typography variant="caption" sx={{ textTransform: 'uppercase', fontSize: 10 }}>
                    {incluirInativas ? 'Turmas totais' : 'Turmas ativas'}
                </Typography>
            </Paper>
          </Paper>

          {/* Título da Seção */}
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    flexDirection: { xs: 'column', sm: 'row' },
                    gap: 1,
                    mb: { xs: 2, sm: 3 },
                }}
            >
                <Typography
                    data-tutorial="tutor-minhas-turmas"
                    sx={{
                        color: 'var(--tutoria-texto, #1B2A4A)',
                        fontWeight: 'bold',
                        fontSize: { xs: '1.25rem', sm: '1.5rem' },
                    }}
                    variant="h5"
                >
                    Minhas Turmas
                </Typography>

                {mostrarSwitch && (
                    <FormControlLabel
                        control={
                            <Switch
                                checked={incluirInativas}
                                onChange={(e) => {
                                    setIncluirInativas(e.target.checked);
                                    setPaginaAtual(0);
                                }}
                                color="primary"
                            />
                        }
                        label="Mostrar turmas inativas"
                        sx={{
                            color: 'var(--tutoria-texto-secundario, #666)',
                            '& .MuiFormControlLabel-label': {
                                fontSize: '0.875rem',
                                fontWeight: 500,
                            },
                        }}
                    />
                )}
            </Box>

          {/* Grid de Turmas */}
          <Grid
            container
            spacing={{ xs: 2, sm: 3 }}
            sx={{ minWidth: 0 }}
          >
            {turmas?.map((turma) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={turma.id}>
                <TurmaCardComponent turma={turma} onVerSala={handleVerSala} />
              </Grid>
            ))}

            {/* Card de Adição */}
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <CriarTurmaCard onCriar={handleCriarTurma} />
            </Grid>
          </Grid>

          <PaginationComponent
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              onChange={setPaginaAtual}
          />

        </Box>
      )}
    </Box>
  );
};