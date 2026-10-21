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
import { chamadaService } from '../../chamada/services/chamadaService';
import {
  avaliacaoService,
  type AvaliacaoAlunoResponse,
} from '../services/avaliacaoService';
import type { CriterioConfigurado } from '../../turmas/services/turmaService';

export default function AvaliacaoPage() {
  const navigate = useNavigate();
  const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
  const [alunos, setAlunos] = useState<
    Array<{
      id: string;
      nome: string;
      fotoUrl?: string | null;
      presente: boolean;
      cargo: string;
      tags: string[];
    }>
  >([]);
  const [criterios, setCriterios] = useState<CriterioConfigurado[]>([]);
  const [nomeTurma, setNomeTurma] = useState('');
  const [dataPlanejada, setDataPlanejada] = useState('');
  const [horarioChamada, setHorarioChamada] = useState<string | null>(null);
  const [carregandoCriterios, setCarregandoCriterios] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [indiceAluno, setIndiceAluno] = useState(0);
  const [avaliacoes, setAvaliacoes] = useState<Record<string, Record<string, number>>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [resultados, setResultados] = useState<Record<string, AvaliacaoAlunoResponse>>({});
  const [salvando, setSalvando] = useState(false);
  const [salvandoFeedback, setSalvandoFeedback] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erroAvaliacao, setErroAvaliacao] = useState('');
  const [erroFeedback, setErroFeedback] = useState('');

  useEffect(() => {
    if (!turmaId || !sessaoId) {
      setErroCarregamento('Não foi possível identificar a turma e a sessão para carregar a avaliação.');
      setCarregandoCriterios(false);
      return;
    }

    let ativo = true;
    setCarregandoCriterios(true);
    setErroCarregamento('');

    Promise.all([
      avaliacaoService.buscarCriteriosDaTurma(turmaId),
      chamadaService.obterChamada(sessaoId),
    ])
      .then(async ([configuracao, chamada]) => {
        if (!ativo) return;
        if (chamada.turmaId !== turmaId) {
          throw new Error('A sessão informada não pertence à turma desta rota.');
        }
        setCriterios(configuracao);
        setNomeTurma(chamada.nomeTurma);
        setDataPlanejada(chamada.dataPlanejada);
        setHorarioChamada(chamada.horarioChamadaRealizada ?? null);
        const alunosDaChamada = chamada.participacoes.map((participacao) => ({
            id: participacao.alunoId,
            nome: participacao.nome,
            fotoUrl: participacao.fotoPerfilUrl,
            presente: participacao.presente,
            cargo: participacao.papelNome ?? '',
            tags: participacao.observacaoIndividual
              ? participacao.observacaoIndividual.split(',').map((tag) => tag.trim()).filter(Boolean)
              : [],
        }));
        setAlunos(alunosDaChamada);
        setFeedbacks(
          Object.fromEntries(
            chamada.participacoes.map((participacao) => [
              participacao.alunoId,
              participacao.feedbackIndividual ?? '',
            ])
          )
        );

        const avaliacoesSalvas = await Promise.all(
          alunosDaChamada
            .filter((aluno) => aluno.presente)
            .map(async (aluno) => ({
              alunoId: aluno.id,
              avaliacao: await avaliacaoService.obterAvaliacao(sessaoId, aluno.id),
            }))
        );
        if (!ativo) return;
        setResultados(Object.fromEntries(
          avaliacoesSalvas.map(({ alunoId, avaliacao }) => [alunoId, avaliacao])
        ));
        setAvaliacoes(
          Object.fromEntries(
            avaliacoesSalvas.map(({ alunoId, avaliacao }) => [
              alunoId,
              Object.fromEntries(
                avaliacao.itens.map((item) => [item.criterioModeloId, item.nivelOrdem])
              ),
            ])
          )
        );
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        setErroCarregamento(
          error instanceof Error ? error.message : 'Não foi possível carregar as rubricas da turma.'
        );
      })
      .finally(() => {
        if (ativo) setCarregandoCriterios(false);
      });

    return () => {
      ativo = false;
    };
  }, [sessaoId, turmaId]);

  const alunoAtual = alunos[indiceAluno];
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
    setIndiceAluno((atual) => (atual + direcao + alunos.length) % alunos.length);
  };

  const salvarAvaliacao = async () => {
    if (!sessaoId || !alunoAtual) {
      setErroAvaliacao('Não foi possível identificar a sessão ou o aluno para salvar a avaliação.');
      return;
    }

    setSalvando(true);
    setErroAvaliacao('');
    try {
      const resultado = await avaliacaoService.avaliarAluno(sessaoId, alunoAtual.id, {
        itens: criteriosAvaliaveis.map((criterio) => ({
          criterioModeloId: criterio.criterioModeloId,
          nivelOrdem: selecoesAluno[criterio.criterioModeloId],
        })),
      });
      setResultados((atuais) => ({ ...atuais, [alunoAtual.id]: resultado }));
      setAvaliacoes((atuais) => ({
        ...atuais,
        [alunoAtual.id]: Object.fromEntries(
          resultado.itens.map((item) => [item.criterioModeloId, item.nivelOrdem])
        ),
      }));
      setMensagem(`Avaliação de ${alunoAtual.nome} salva com sucesso.`);
    } catch (error) {
      setErroAvaliacao(
        error instanceof Error ? error.message : 'Não foi possível salvar a avaliação deste aluno.'
      );
    } finally {
      setSalvando(false);
    }
  };

  const salvarFeedback = async () => {
    if (!sessaoId || !alunoAtual) {
      setErroFeedback('Não foi possível identificar a sessão ou o aluno para salvar o feedback.');
      return;
    }

    const feedbackIndividual = (feedbacks[alunoAtual.id] ?? '').trim();
    if (!feedbackIndividual) {
      setErroFeedback('Informe um feedback antes de salvar.');
      return;
    }

    setSalvandoFeedback(true);
    setErroFeedback('');
    try {
      await avaliacaoService.salvarFeedback(sessaoId, alunoAtual.id, { feedbackIndividual });
      setMensagem(`Feedback de ${alunoAtual.nome} salvo com sucesso.`);
    } catch (error) {
      setErroFeedback(
        error instanceof Error ? error.message : 'Não foi possível salvar o feedback deste aluno.'
      );
    } finally {
      setSalvandoFeedback(false);
    }
  };

  const semDadosDaChamada = alunos.length === 0;
  const sessaoIndisponivel = !sessaoId;
  const semRubricas =
    criteriosAvaliaveis.length === 0 ||
    criteriosAvaliaveis.some((criterio) => criterio.rubricas.length === 0);

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <AppScreenHeader
        title={nomeTurma || 'Avaliação da sessão'}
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
              {[dataSessao && `Sessão · ${dataSessao}`, horarioChamadaFormatado && `Chamada · ${horarioChamadaFormatado}`]
                .filter(Boolean)
                .join(' · ') || 'Avaliação individual dos alunos'}
            </Typography>
          </Box>
          {alunoAtual && (
            <Chip
              icon={<CheckCircleOutlineRoundedIcon />}
              label={`${totalAvaliacoesSalvas} de ${alunos.length} avaliações salvas`}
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
      ) : carregandoCriterios ? (
        <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} py={8}>
          <CircularProgress />
          <Typography color="text.secondary">Carregando dados da avaliação...</Typography>
        </Stack>
      ) : semDadosDaChamada ? (
        <Alert severity="info" sx={{ borderRadius: 3 }}>
          <AlertTitle>Alunos indisponíveis</AlertTitle>
          Não há alunos cadastrados para esta sessão.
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
            {erroFeedback && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {erroFeedback}
              </Alert>
            )}
            <Button
              variant="outlined"
              onClick={salvarFeedback}
              disabled={!feedbacks[alunoAtual.id]?.trim() || salvandoFeedback}
              startIcon={salvandoFeedback ? <CircularProgress size={18} /> : undefined}
              sx={{ mt: 1.5, textTransform: 'none', fontWeight: 700 }}
            >
              {salvandoFeedback ? 'Salvando feedback...' : 'Salvar feedback'}
            </Button>
          </Paper>

          {!alunoAtual.presente && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Este aluno está ausente na chamada e o backend não permite avaliá-lo.
            </Alert>
          )}
          {carregandoCriterios && (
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
              carregandoCriterios ||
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
          >
            {salvando ? 'Salvando avaliação...' : avaliacaoAtualSalva ? 'Atualizar avaliação' : 'Salvar avaliação'}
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
