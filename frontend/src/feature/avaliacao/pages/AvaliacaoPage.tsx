import { useEffect, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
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
import { useNavigate, useParams } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';

// Hooks do TanStack Query
import { useBuscarConfiguracaoAvaliacao } from '../../../shared/hooks/query/useBuscarConfiguracaoAvaliacao';
import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useBuscarAvaliacaoAluno } from '../../../shared/hooks/query/useBuscarAvaliacaoAluno';
import { useAvaliarAluno } from '../../../shared/hooks/update/useAvaliarAluno';
import { useSalvarFeedbackIndividual } from '../../../shared/hooks/update/useSalvarFeedbackIndividual';

import { type AvaliacaoAlunoResponse } from '../../../shared/services/avaliacaoService';

export default function AvaliacaoPage() {
  const navigate = useNavigate();
  const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();

  const [indiceAluno, setIndiceAluno] = useState(0);
  const [avaliacoes, setAvaliacoes] = useState<Record<string, Record<string, number>>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [resultados, setResultados] = useState<Record<string, AvaliacaoAlunoResponse>>({});
  const [mensagem, setMensagem] = useState('');
  const [erroAvaliacao, setErroAvaliacao] = useState('');

  // Queries TanStack Query
  const {
    data: criterios = [],
    isLoading: carregandoCriterios,
    error: erroConfiguracao,
  } = useBuscarConfiguracaoAvaliacao(turmaId || '');

  const {
    data: chamada,
    isLoading: carregandoChamada,
    error: erroChamada,
  } = useBuscarChamada(sessaoId || '', Boolean(sessaoId));

  const {
    data: sessao,
    isLoading: carregandoSessao,
    error: erroSessao,
  } = useBuscarSessaoPorId(sessaoId || '');

  // Mutações TanStack Query
  const avaliarAlunoMutation = useAvaliarAluno();
  const salvarFeedbackMutation = useSalvarFeedbackIndividual();

  useEffect(() => {
    setIndiceAluno(0);
  }, [sessaoId, turmaId]);

  // Mapeamento dos alunos vindos da chamada
  const alunos = chamada?.participacoes.map((participacao) => ({
    id: participacao.alunoId,
    nome: participacao.nome,
    fotoUrl: participacao.fotoPerfilUrl,
    presente: participacao.presente,
    cargo: participacao.papelNome ?? '',
    tags: participacao.observacaoIndividual
      ? participacao.observacaoIndividual.split(',').map((tag) => tag.trim()).filter(Boolean)
      : [],
  })) ?? [];

  // Inicializa feedbacks vindos da chamada uma única vez quando a chamada é carregada
  useEffect(() => {
    if (chamada?.participacoes) {
      setFeedbacks(
        Object.fromEntries(
          chamada.participacoes.map((participacao) => [
            participacao.alunoId,
            participacao.feedbackIndividual ?? '',
          ])
        )
      );
    }
  }, [chamada]);

  const alunoAtual = alunos.filter((a) => a.presente)[indiceAluno];

  // Busca avaliação individual do aluno atual de forma reativa
  const { data: avaliacaoAlunoSalva } = useBuscarAvaliacaoAluno(
    sessaoId || '',
    alunoAtual?.id || '',
    Boolean(sessaoId && alunoAtual?.id && alunoAtual.presente)
  );

  useEffect(() => {
    if (!avaliacaoAlunoSalva || !alunoAtual) return;

    setResultados((atuais) => ({
      ...atuais,
      [alunoAtual.id]: avaliacaoAlunoSalva,
    }));

    setAvaliacoes((atuais) => {
      // Não sobrescreve alterações locais já realizadas.
      if (atuais[alunoAtual.id]) {
        return atuais;
      }

      return {
        ...atuais,
        [alunoAtual.id]: Object.fromEntries(
          avaliacaoAlunoSalva.itens.map((item) => [
            item.criterioModeloId,
            item.nivelOrdem,
          ])
        ),
      };
    });
  }, [avaliacaoAlunoSalva, alunoAtual?.id]);

  const erroCarregamento = (() => {
    if (!turmaId || !sessaoId) {
      return 'Não foi possível identificar a turma e a sessão para carregar a avaliação.';
    }
    if (chamada && chamada.turmaId !== turmaId) {
      return 'A sessão informada não pertence à turma desta rota.';
    }
    const err = erroConfiguracao || erroChamada || erroSessao;
    if (err) {
      return err instanceof Error ? err.message : 'Não foi possível carregar os dados da avaliação.';
    }
    return '';
  })();

  const alunosPresentes = alunos.filter((aluno) => aluno.presente);
  const selecoesAluno = alunoAtual ? avaliacoes[alunoAtual.id] ?? {} : {};
  const criteriosAvaliaveis = criterios;
  const criteriosAvaliados = criteriosAvaliaveis.filter(
    (criterio) => selecoesAluno[criterio.criterioModeloId] !== undefined
  ).length;

  const resultadoAtual = alunoAtual ? resultados[alunoAtual.id] : undefined;
  const avaliacaoAtualSalva = Boolean(resultadoAtual?.itens.length);
  const totalAvaliacoesSalvas = Object.values(resultados).filter(
    (resultado) => resultado.itens.length > 0
  ).length;

  const dataPlanejada = sessao?.dataPlanejada || chamada?.dataPlanejada;
  const nomeTurma = sessao?.nomeTurma || chamada?.nomeTurma || '';
  const horarioChamada = chamada?.horarioChamadaRealizada ?? null;

  const dataSessao = dataPlanejada
    ? new Date(`${dataPlanejada}T00:00:00`).toLocaleDateString('pt-BR')
    : null;
  const horarioChamadaFormatado = horarioChamada
    ? new Date(horarioChamada).toLocaleTimeString('pt-BR', {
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
    setResultados((atuais) => {
      const novosResultados = { ...atuais };
      delete novosResultados[alunoAtual.id];
      return novosResultados;
    });
  };

  const alterarFeedback = (feedback: string) => {
    if (!alunoAtual) return;
    setFeedbacks((atuais) => ({ ...atuais, [alunoAtual.id]: feedback }));
  };

  const navegarAluno = (direcao: -1 | 1) => {
    setIndiceAluno((atual) =>
      (atual + direcao + alunosPresentes.length) % alunosPresentes.length
    );
  };

  const salvarAvaliacao = async () => {
    if (!sessaoId || !alunoAtual) {
      setErroAvaliacao('Não foi possível identificar a sessão ou o aluno para salvar a avaliação.');
      return;
    }

    setErroAvaliacao('');
    try {
      const resultado = await avaliarAlunoMutation.mutateAsync({
        sessaoId,
        alunoId: alunoAtual.id,
        dados: {
          itens: criteriosAvaliaveis.map((criterio) => ({
            criterioModeloId: criterio.criterioModeloId,
            nivelOrdem: selecoesAluno[criterio.criterioModeloId],
          })),
        },
      });

      setResultados((atuais) => ({ ...atuais, [alunoAtual.id]: resultado }));
      setAvaliacoes((atuais) => ({
        ...atuais,
        [alunoAtual.id]: Object.fromEntries(
          resultado.itens.map((item) => [item.criterioModeloId, item.nivelOrdem])
        ),
      }));

      const feedbackIndividual = (feedbacks[alunoAtual.id] ?? '').trim();
      if (feedbackIndividual) {
        await salvarFeedbackMutation.mutateAsync({
          sessaoId,
          alunoId: alunoAtual.id,
          dados: { feedbackIndividual },
        });
      }

      setMensagem(`Alterações de ${alunoAtual.nome} salvas com sucesso.`);
    } catch (error) {
      setErroAvaliacao(
        error instanceof Error ? error.message : 'Não foi possível salvar a avaliação deste aluno.'
      );
    }
  };

  const carregandoGeral = carregandoCriterios || carregandoChamada || carregandoSessao;
  const semDadosDaChamada = alunos.length === 0;
  const sessaoIndisponivel = !sessaoId;
  const semRubricas =
    criteriosAvaliaveis.length === 0 ||
    criteriosAvaliaveis.some((criterio) => criterio.rubricas.length === 0);
  const salvando = avaliarAlunoMutation.isPending || salvarFeedbackMutation.isPending;

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <AppScreenHeader
        title={nomeTurma || 'Avaliação da sessão'}
        onBack={() => navigate(-1)}
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 2,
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
              {[dataSessao && `Sessão · ${dataSessao}`, horarioChamadaFormatado && `Chamada · ${horarioChamadaFormatado}`]
                .filter(Boolean)
                .join(' · ') || 'Avaliação individual dos alunos'}
            </Typography>
          </Box>
          {alunoAtual && (
            <Chip
              icon={<CheckCircleOutlineRoundedIcon />}
              label={`${totalAvaliacoesSalvas} de ${alunosPresentes.length} avaliações salvas`}
              variant="outlined"
              color="primary"
              sx={{ fontWeight: 600 }}
            />
          )}
        </Stack>
      </Box>

      {erroCarregamento ? (
        <Alert severity="error" sx={{ borderRadius: 3 }}>
          {erroCarregamento}
        </Alert>
      ) : carregandoGeral ? (
        <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} py={8}>
          <CircularProgress />
          <Typography color="text.secondary">Carregando dados da avaliação...</Typography>
        </Stack>
      ) : semDadosDaChamada ? (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          <AlertTitle>Alunos indisponíveis</AlertTitle>
          Não há alunos cadastrados para esta sessão.
        </Alert>
      ) : alunosPresentes.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          <AlertTitle>Nenhum aluno presente</AlertTitle>
          Não há alunos presentes na chamada para realizar a avaliação.
        </Alert>
      ) : (
        <>
          {erroAvaliacao && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {erroAvaliacao}
            </Alert>
          )}
          {avaliacaoAtualSalva && resultadoAtual && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Avaliação salva. Nota das rubricas:{' '}
              {resultadoAtual.notaTutorSessao?.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }) ?? '—'}
              {resultadoAtual.notaComPapel !== null &&
                ` · Nota com papel: ${resultadoAtual.notaComPapel.toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`}
            </Alert>
          )}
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
                <Avatar
                  src={alunoAtual.fotoUrl ?? undefined}
                  alt={alunoAtual.nome}
                  sx={{ width: 52, height: 52 }}
                >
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
            {alunosPresentes.map((aluno, indice) => (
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
              {indiceAluno + 1} de {alunosPresentes.length} alunos
            </Typography>
          </Stack>

          {semRubricas ? (
            <Alert severity="info" sx={{ borderRadius: 3, mb: 3 }}>
              <AlertTitle>Rubricas não fornecidas</AlertTitle>
              Os critérios e todos os seus níveis devem vir completos do modelo de avaliação da turma.
              Esta tela não busca nem cria rubricas e não exibirá critérios de exemplo.
            </Alert>
          ) : (
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: 3,
                mb: 3,
                maxHeight: 'calc(100vh - 280px)',
                overflowY: 'auto',
              }}
            >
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
                              control={<Radio size="small" disabled={!alunoAtual.presente} />}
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

          {!alunoAtual.presente && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Este aluno está ausente na chamada e não é possível avaliá-lo.
            </Alert>
          )}
          {carregandoGeral && (
            <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} mb={2}>
              <CircularProgress size={20} />
              <Typography variant="body2" color="text.secondary">
                Carregando rubricas da turma...
              </Typography>
            </Stack>
          )}
          {semRubricas && (
            <Alert severity="info" sx={{ mb: 2 }}>
              <AlertTitle>Rubricas indisponíveis</AlertTitle>
              A turma ainda não possui critérios com rubricas configurados.
            </Alert>
          )}
          <Button
            fullWidth
            variant="contained"
            size="large"
            disabled={
              carregandoGeral ||
              Boolean(erroCarregamento) ||
              semRubricas ||
              criteriosAvaliados !== criteriosAvaliaveis.length ||
              !alunoAtual.presente ||
              sessaoIndisponivel ||
              salvando
            }
            onClick={salvarAvaliacao}
            startIcon={salvando ? <CircularProgress size={18} color="inherit" /> : undefined}
            sx={{ py: 1.5, borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
            style={{ position: 'sticky', bottom: 16, zIndex: 2 }}
          >
            {salvando ? 'Salvando alterações...' : 'Salvar alterações'}
          </Button>
        </>
      )}

      <Snackbar
        open={Boolean(mensagem)}
        autoHideDuration={5000}
        onClose={() => setMensagem('')}
        message={mensagem}
      />
    </Container>
  );
}