import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Grid, Paper, CircularProgress, Alert } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { TurmaCardComponent } from '../components/TurmaCardComponent';
import type { Turma } from '../components/TurmaCardComponent';
import { CriarTurmaCard } from '../components/CriarTurmaCard';
import { useNavigate } from 'react-router-dom';
import { turmaService } from '../../../shared/services/turmaService';
import type { TurmaResponseDTO } from '../../../shared/services/turmaService';

// Imagem do mascote (jacaré) - substitua pelo caminho correto do seu projeto
import MascotImage from '../../../assets/placeholder.png';
import PaginationComponent from '../../../shared/components/PaginationComponent';

export const HomeTutorPage: React.FC = () => {
  const navigate = useNavigate();

  // Estados de dados da API
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [paginaAtual, setPaginaAtual] = useState<number>(0);
  const [tamanhoPagina] = useState<number>(2);
  const [totalPaginas, setTotalPaginas] = useState<number>(0);

  // Nome do professor vindo do usuário logado (pode adaptar para pegar de localStorage/Context)
  const extractName = () => {
    const rawUser = localStorage.getItem('@user');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      return parsed.nome;
    }
  }

  // Buscar turmas na API ao montar o componente
  useEffect(() => {
    fetchTurmas();
  }, [paginaAtual, tamanhoPagina]);

  const fetchTurmas = async () => {
    try {
      setLoading(true);
      setError('');

      // Chamada GET para /api/turmas/minhas-turmas?incluirInativas=true
      const response = await turmaService.listarMinhasTurmas(true, paginaAtual, tamanhoPagina);

      // Converte o TurmaResponseDTO[] do backend para o tipo Turma esperado pelo Card
      const turmasFormatadas: Turma[] = (response.content || []).map((dto: TurmaResponseDTO) => ({
        id: dto.id,
        nome: dto.nome,
        tutor: dto.professorNome, // Ou pegue o nome dinâmico
        disciplina: dto.nomeDisciplina || 'Geral', // Mapeamento fallback
        status: dto.ativa ? 'Ativa' : 'Finalizado',
      }));

      setTurmas(turmasFormatadas);
      setTotalPaginas(response.totalPages);
    } catch (err: any) {
      console.error('Erro ao buscar turmas:', err);
      setError(err.message || 'Não foi possível carregar suas turmas.');
    } finally {
      setLoading(false);
    }
  };

  const handleCriarTurma = () => {
    navigate('/turmas/criar');
  };

  const handleVerSala = (id: string) => {
    navigate(`/turmas/${id}`);
  };

  const turmasAtivasCount = turmas.filter((t) => t.status === 'Ativa').length;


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
        <CircularProgress size={48} sx={{ color: '#0066B3' }} />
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
          {error}
        </Alert>
      )}

      {turmas.length === 0 ? (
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
                variant="h3"
                sx={{
                  color: '#0066B3',
                  mb: 2,
                  fontWeight: 'bold',
                  fontSize: { xs: '1.5rem', sm: '2.5rem' },
                  lineHeight: 1.2,
                }}
              >
                Boas-vindas, <Box component="span" sx={{ color: '#FF5722' }}>{extractName()}!</Box>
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
                  mb: { xs: 4, sm: 0 },
                  width: { xs: '100%', sm: 'auto' },
                }}
              >
                Criar nova sala
              </Button>

              <Paper
                variant="outlined"
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 3,
                  borderColor: '#E0E0E0',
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
                    backgroundColor: '#0066B3',
                    flexShrink: 0,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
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
                variant="h4"
                sx={{
                  mb: 1,
                  fontWeight: 'bold',
                  fontSize: { xs: '1.75rem', sm: '2.125rem' },
                  lineHeight: 1.2,
                }}
              >
                Boas-vindas, <Box component="span" sx={{ color: '#FF5722' }}>{extractName()}!</Box>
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
                Turmas Ativas
              </Typography>
            </Paper>
          </Paper>

          {/* Título da Seção */}
          <Typography
            sx={{
              color: '#1B2A4A',
              mb: { xs: 2, sm: 3 },
              fontWeight: 'bold',
              fontSize: { xs: '1.25rem', sm: '1.5rem' },
            }}
            variant="h5"
          >
            Minhas Turmas
          </Typography>

          {/* Grid de Turmas */}
          <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ minWidth: 0 }}>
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