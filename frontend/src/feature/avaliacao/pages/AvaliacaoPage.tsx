import { useMemo, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  FormControlLabel,
  Paper,
  Radio,
  RadioGroup,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import { useLocation, useNavigate } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import type { AvaliacaoNavigationState } from '../types';

export default function AvaliacaoPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as AvaliacaoNavigationState | null;
  const alunos = state?.alunos ?? [];
  const criterios = state?.criterios ?? [];
  const [indiceAluno, setIndiceAluno] = useState(0);
  const [avaliacoes, setAvaliacoes] = useState<Record<string, Record<string, number>>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [alunosConcluidos, setAlunosConcluidos] = useState<string[]>([]);
  const [avisoConclusao, setAvisoConclusao] = useState(false);

  const alunoAtual = alunos[indiceAluno];
  const selecoesAluno = alunoAtual ? avaliacoes[alunoAtual.id] ?? {} : {};
  const criteriosAvaliaveis = useMemo(() => criterios, [criterios]);
  const criteriosAvaliados = criteriosAvaliaveis.filter(
    (criterio) => selecoesAluno[criterio.criterioModeloId] !== undefined
  ).length;
  const dataSessao = state?.dataPlanejada
    ? new Date(`${state.dataPlanejada}T00:00:00`).toLocaleDateString('pt-BR')
    : null;
  const horarioChamada = state?.horarioChamadaRealizada
    ? new Date(state.horarioChamadaRealizada).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  const alterarSelecao = (criterioId: string, nivelOrdem: number) => {
    if (!alunoAtual) return;

    setAvaliacoes((atuais) => ({
      ...atuais,
      [alunoAtual.id]: {
        ...atuais[alunoAtual.id],
        [criterioId]: nivelOrdem,
      },
    }));
  };

  const alterarFeedback = (feedback: string) => {
    if (!alunoAtual) return;
    setFeedbacks((atuais) => ({ ...atuais, [alunoAtual.id]: feedback }));
  };

  const navegarAluno = (direcao: -1 | 1) => {
    setIndiceAluno((atual) => (atual + direcao + alunos.length) % alunos.length);
  };

  const concluirAvaliacaoLocal = () => {
    if (!alunoAtual) return;
    setAlunosConcluidos((atuais) =>
      atuais.includes(alunoAtual.id) ? atuais : [...atuais, alunoAtual.id]
    );
    setAvisoConclusao(true);
  };

  const semDadosDaChamada = alunos.length === 0;
  const semRubricas =
    criteriosAvaliaveis.length === 0 ||
    criteriosAvaliaveis.some((criterio) => criterio.rubricas.length === 0);

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <AppScreenHeader
        title={state?.turmaNome || 'Avaliação da sessão'}
        onBack={() => navigate(-1)}
        sx={{
          py: 0,
          ml: 0,
          mb: 3,
          bgcolor: 'transparent',
          '& .MuiTypography-root': {
            fontSize: { xs: 20, sm: 24 },
            fontWeight: 700,
            lineHeight: 1.2,
          },
        }}
      />

      <Box sx={{ mb: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          gap={1}
        >
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
              Avaliação por rubrica
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {[state?.modeloNome, dataSessao && `Sessão · ${dataSessao}`, horarioChamada && `Chamada · ${horarioChamada}`]
                .filter(Boolean)
                .join(' · ') || 'Avaliação individual dos alunos'}
            </Typography>
          </Box>
          {alunoAtual && (
            <Chip
              icon={<CheckCircleOutlineRoundedIcon />}
              label={`${alunosConcluidos.length} de ${alunos.length} concluídas localmente`}
              variant="outlined"
              color="primary"
              sx={{ fontWeight: 600 }}
            />
          )}
        </Stack>
      </Box>

      {semDadosDaChamada ? (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          <AlertTitle>Alunos indisponíveis</AlertTitle>
          Inicie a avaliação a partir de uma sessão para exibir os alunos.
        </Alert>
      ) : (
        <>
          <Paper
            variant="outlined"
            sx={{
              position: 'relative',
              p: { xs: 2, sm: 2.5 },
              borderRadius: 3,
              mb: 2,
            }}
          >
            <Button
              aria-label="Aluno anterior"
              onClick={() => navegarAluno(-1)}
              sx={{
                position: 'absolute',
                left: { xs: 2, sm: 8 },
                top: '50%',
                transform: 'translateY(-50%)',
                minWidth: 36,
                width: 36,
                height: 36,
                borderRadius: '50%',
              }}
            >
              <ArrowBackIosNewRoundedIcon fontSize="small" />
            </Button>

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              alignItems={{ xs: 'center', sm: 'center' }}
              justifyContent="space-between"
              gap={2}
              sx={{ px: { xs: 4, sm: 5 } }}
            >
              <Stack direction="row" alignItems="center" spacing={1.5} minWidth={0}>
                <Avatar src={alunoAtual.fotoUrl} alt={alunoAtual.nome} sx={{ width: 52, height: 52 }}>
                  {alunoAtual.nome.charAt(0)}
                </Avatar>
                <Box minWidth={0}>
                  <Typography variant="subtitle1" fontWeight={700} noWrap>
                    {alunoAtual.nome}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {alunoAtual.cargo || 'Sem papel atribuído'}
                    {!alunoAtual.presente && ' · Ausente'}
                  </Typography>
                </Box>
              </Stack>

              <Box textAlign={{ xs: 'center', sm: 'right' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  CRITÉRIOS AVALIADOS
                </Typography>
                <Typography variant="h6" color="primary.main" fontWeight={800}>
                  {criteriosAvaliados}/{criteriosAvaliaveis.length}
                </Typography>
              </Box>
            </Stack>

            {alunoAtual.tags.length > 0 && (
              <Stack
                direction="row"
                flexWrap="wrap"
                gap={1}
                sx={{ mt: 2, pl: { xs: 4, sm: 5 } }}
              >
                {alunoAtual.tags.map((tag) => (
                  <Chip key={tag} label={tag} size="small" color="primary" variant="outlined" />
                ))}
              </Stack>
            )}

            <Button
              aria-label="Próximo aluno"
              onClick={() => navegarAluno(1)}
              sx={{
                position: 'absolute',
                right: { xs: 2, sm: 8 },
                top: '50%',
                transform: 'translateY(-50%)',
                minWidth: 36,
                width: 36,
                height: 36,
                borderRadius: '50%',
              }}
            >
              <ArrowForwardIosRoundedIcon fontSize="small" />
            </Button>
          </Paper>

          <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} mb={3}>
            {alunos.map((aluno, indice) => (
              <Button
                key={aluno.id}
                aria-label={`Selecionar ${aluno.nome}`}
                onClick={() => setIndiceAluno(indice)}
                sx={{
                  minWidth: 10,
                  width: indice === indiceAluno ? 20 : 10,
                  height: 10,
                  p: 0,
                  borderRadius: 5,
                  bgcolor: indice === indiceAluno ? 'primary.main' : 'grey.300',
                  '&:hover': { bgcolor: indice === indiceAluno ? 'primary.dark' : 'grey.400' },
                }}
              />
            ))}
            <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
              {indiceAluno + 1} de {alunos.length} alunos
            </Typography>
          </Stack>

          {semRubricas ? (
            <Alert severity="info" sx={{ borderRadius: 3, mb: 3 }}>
              <AlertTitle>Rubricas não fornecidas</AlertTitle>
              Os critérios e todos os seus níveis devem vir completos do modelo de avaliação da turma.
              Esta tela não busca nem cria rubricas e não exibirá critérios de exemplo.
            </Alert>
          ) : (
            <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, mb: 3 }}>
              <Stack direction="row" alignItems="center" spacing={1} mb={2.5}>
                <GroupsRoundedIcon color="primary" />
                <Typography variant="h6" fontWeight={800}>
                  Critérios da rubrica
                </Typography>
              </Stack>

              <Stack spacing={3}>
                {criteriosAvaliaveis.map((criterio) => (
                  <Box
                    key={criterio.criterioModeloId}
                    sx={{ pb: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  >
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      gap={0.5}
                      mb={1.5}
                    >
                      <Box>
                        <Typography variant="subtitle1" fontWeight={800}>
                          {criterio.nome}
                        </Typography>
                        {criterio.descricao && (
                          <Typography variant="body2" color="text.secondary">
                            {criterio.descricao}
                          </Typography>
                        )}
                      </Box>
                      <Chip label={`Peso ${criterio.peso}%`} size="small" variant="outlined" />
                    </Stack>

                    <RadioGroup
                      name={`criterio-${alunoAtual.id}-${criterio.criterioModeloId}`}
                      value={selecoesAluno[criterio.criterioModeloId] ?? ''}
                      onChange={(_, valor) => alterarSelecao(criterio.criterioModeloId, Number(valor))}
                    >
                      <Stack spacing={0.5}>
                        {[...criterio.rubricas]
                          .sort((a, b) => a.nivelOrdem - b.nivelOrdem)
                          .map((rubrica) => (
                            <FormControlLabel
                              key={rubrica.nivelOrdem}
                              value={rubrica.nivelOrdem}
                              control={<Radio size="small" />}
                              label={
                                <Typography variant="body2">
                                  <Box component="span" fontWeight={700}>
                                    {rubrica.percentual}% —{' '}
                                  </Box>
                                  {rubrica.descricaoCustomizada}
                                </Typography>
                              }
                              sx={{
                                m: 0,
                                py: 0.25,
                                px: 1,
                                borderRadius: 2,
                                '&:hover': { bgcolor: 'action.hover' },
                              }}
                            />
                          ))}
                      </Stack>
                    </RadioGroup>
                  </Box>
                ))}
              </Stack>
            </Paper>
          )}

          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, mb: 3 }}>
            <Typography variant="h6" fontWeight={800} mb={1.5}>
              Feedback individual
            </Typography>
            <TextField
              fullWidth
              multiline
              minRows={4}
              value={feedbacks[alunoAtual.id] ?? ''}
              onChange={(event) => alterarFeedback(event.target.value)}
              placeholder="Registre um comentário sobre o desempenho deste aluno."
            />
          </Paper>

          <Button
            fullWidth
            variant="contained"
            size="large"
            disabled={semRubricas || criteriosAvaliados !== criteriosAvaliaveis.length}
            onClick={concluirAvaliacaoLocal}
            sx={{ py: 1.5, borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
          >
            Marcar como concluída localmente
          </Button>
          <Typography variant="caption" display="block" textAlign="center" color="text.secondary" mt={1}>
            As escolhas ficam apenas na memória desta página e serão perdidas ao sair ou atualizar.
          </Typography>
        </>
      )}

      <Snackbar
        open={avisoConclusao}
        autoHideDuration={5000}
        onClose={() => setAvisoConclusao(false)}
        message="Avaliação marcada como concluída somente nesta sessão do navegador."
      />
    </Container>
  );
}
