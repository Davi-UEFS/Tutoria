
import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Paper,
  Typography,
  Grid,
  Button,
  Switch,
  Divider,
  TextField,
  Snackbar,
  Alert,
  CircularProgress,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { FormulaNotasCard } from '../components/FormulaNotasCard';
import type { ModeloOption, PesoKey, Pesos } from '../components/FormulaNotasCard';
import { textFieldSx } from '../components/textFieldSx';
import { turmaService, TurmaApiError } from '../services/turmaService';
import { modeloService } from '../services/modeloService';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';

const SectionHeader: React.FC<{ number: string; title: string }> = ({
                                                                      number,
                                                                      title,
                                                                    }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
      <Typography sx={{ fontWeight: 800, color: '#0066B3' }}>
        {number}
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 800, color: '#333' }}>
        {title}
      </Typography>
    </Box>
);

export const CriarTurmaPage: React.FC = () => {
  const navigate = useNavigate();
  const { turmaId } = useParams<{ turmaId: string }>();
  const editando = Boolean(turmaId);

  const [carregandoTurma, setCarregandoTurma] = useState(editando);
  const [turmaCarregada, setTurmaCarregada] = useState(false);
  const [modelosDisponiveis, setModelosDisponiveis] = useState<ModeloOption[]>([]);

  useEffect(() => {
    modeloService
        .listarModelos()
        .then((data) =>
            setModelosDisponiveis(data as unknown as ModeloOption[])
        )
        .catch((err) =>
            console.error('Erro ao carregar modelos estruturais:', err)
        );
  }, []);

  // 1. Dados da turma
  const [nomeTurma, setNomeTurma] = useState('');
  const [nomeDisciplina, setNomeDisciplina] = useState('');
  const [cargaHoraria, setCargaHoraria] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  // 2. Controle HTTP
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // 3. Modelo base e pesos
  const [modeloBase, setModeloBase] = useState('');
  const [pesos, setPesos] = useState<Pesos>({
    assiduidade: 60,
    discussao: 20,
    contribuicao: 20,
    progresso: 0,
  });

  // 4. Autoavaliação, avaliação por pares e status
  const [autoavaliacao, setAutoavaliacao] = useState(true);
  const [avaliacaoPares, setAvaliacaoPares] = useState(true);
  const [turmaAtiva, setTurmaAtiva] = useState(true);

  // Carrega os dados da turma ao editar
  useEffect(() => {
    if (!turmaId) return;

    let cancelado = false;

    setCarregandoTurma(true);

    turmaService
        .buscarPorId(turmaId)
        .then((turma) => {
          if (cancelado) return;

          setNomeTurma(turma.nome);
          setNomeDisciplina(turma.nomeDisciplina);
          setCargaHoraria(String(turma.cargaHoraria));
          setDataInicio(turma.dataInicioPeriodo);
          setDataFim(turma.dataFimPeriodo);

          const pesosRecebidos = [
            turma.pesoTutor,
            turma.pesoAutovaliacao,
            turma.pesoAvaliacaoPares,
          ];

          const pesosEmPercentual =
              pesosRecebidos.every((peso) => peso <= 1) &&
              Math.abs(
                  pesosRecebidos.reduce((soma, peso) => soma + peso, 0) - 1
              ) < 0.01;

          const converterPeso = (peso: number) =>
              pesosEmPercentual ? peso * 100 : peso;

          setPesos({
            assiduidade: converterPeso(turma.pesoTutor),
            discussao: converterPeso(turma.pesoAutovaliacao),
            contribuicao: converterPeso(turma.pesoAvaliacaoPares),
            progresso: 0,
          });

          setAutoavaliacao(turma.autoavaliacao);
          setAvaliacaoPares(turma.avaliacaoPares);
          setTurmaAtiva(turma.ativa);
          setTurmaCarregada(true);
        })
        .catch((err: unknown) => {
          if (!cancelado) {
            setErrorMessage(
                err instanceof Error
                    ? err.message
                    : 'Não foi possível carregar a turma.'
            );
          }
        })
        .finally(() => {
          if (!cancelado) setCarregandoTurma(false);
        });

    return () => {
      cancelado = true;
    };
  }, [turmaId]);

  // Soma dos pesos
  const somaPesos = Object.values(pesos).reduce(
      (soma, peso) => soma + Number(peso || 0),
      0
  );

  // Seleção do modelo base e configuração dos pesos
  const handleModeloBaseChange = (
      modeloId: string,
      modeloSelecionado?: ModeloOption
  ) => {
    setModeloBase(modeloId);

    if (modeloSelecionado?.criterios) {
      const novosPesos: Pesos = {};

      modeloSelecionado.criterios.forEach((criterio) => {
        novosPesos[criterio.id] = criterio.pesoPadrao;
      });

      setPesos(novosPesos);
    } else {
      setPesos({
        assiduidade: 60,
        discussao: 20,
        contribuicao: 20,
        progresso: 0,
      });
    }
  };

  const handleAlterarPeso = (chave: string, valor: number) => {
    setPesos((pesosAtuais) => ({
      ...pesosAtuais,
      [chave as PesoKey]: valor,
    }));
  };

  // Envio do formulário
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ALTERAÇÃO: impede criar ou editar sem modelo base
    if (!modeloBase) {
      setErrorMessage('Selecione um modelo base antes de continuar.');
      return;
    }

    if (somaPesos !== 100) {
      setErrorMessage(
          'A soma dos pesos deve ser exatamente igual a 100%.'
      );
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setFieldErrors({});

    const cargaHorariaNumerica =
        parseInt(cargaHoraria.replace(/\D/g, ''), 10) || 0;

    const payload = {
      nome: nomeTurma,
      nomeDisciplina: nomeDisciplina || nomeTurma,
      dataInicioPeriodo: dataInicio,
      dataFimPeriodo: dataFim,
      cargaHoraria: cargaHorariaNumerica,
      professorId: null,
      modeloEstruturalId: modeloBase,
      criteriosConfigurados: Object.entries(pesos).map(
          ([criterioModeloId, peso]) => ({
            criterioModeloId,
            peso: Number(peso),
            ehBonus: false,
          })
      ),
      // Campos legados obrigatórios no DTO da API
      pesoTutor: Number(pesos.assiduidade ?? 60),
      pesoAutovaliacao: Number(pesos.discussao ?? 20),
      pesoAvaliacaoPares: Number(pesos.contribuicao ?? 20),
      autoavaliacao,
      avaliacaoPares,
    };

    try {
      if (editando && turmaId) {
        await turmaService.atualizarTurma(turmaId, {
          nome: payload.nome,
          nomeDisciplina: payload.nomeDisciplina,
          dataInicioPeriodo: payload.dataInicioPeriodo,
          dataFimPeriodo: payload.dataFimPeriodo,
          cargaHoraria: payload.cargaHoraria,
          pesoTutor: payload.pesoTutor,
          pesoAutovaliacao: payload.pesoAutovaliacao,
          pesoAvaliacaoPares: payload.pesoAvaliacaoPares,
          autoavaliacao: payload.autoavaliacao,
          avaliacaoPares: payload.avaliacaoPares,
          ativa: turmaAtiva,
        });

        navigate(`/turmas/${turmaId}`);
      } else {
        await turmaService.criarTurma(payload);
        navigate('/home-tutor');
      }
    } catch (err: unknown) {
      setErrorMessage(
          err instanceof Error
              ? err.message
              : 'Ocorreu um erro ao cadastrar a turma.'
      );

      setFieldErrors(
          err instanceof TurmaApiError ? err.fieldErrors : {}
      );
    } finally {
      setLoading(false);
    }
  };

  const limparErroCampo = (campo: string) => {
    setFieldErrors((errosAtuais) => {
      if (!errosAtuais[campo]) return errosAtuais;

      const novosErros = { ...errosAtuais };
      delete novosErros[campo];

      return novosErros;
    });
  };

  return (
      <Container
          maxWidth="md"
          sx={{
            width: '100%',
            px: { xs: 0, sm: 2 },
            py: { xs: 0, sm: 4 },
          }}
      >
        <Paper
            elevation={0}
            sx={{
              width: '100%',
              p: { xs: 2, sm: 5 },
              borderRadius: { xs: 0, sm: 4 },
              border: { xs: 'none', sm: '1px solid #E0E0E0' },
              backgroundColor: '#FFFFFF',
            }}
        >
          <AppScreenHeader
              title={editando ? 'Editar turma' : 'Criar nova turma'}
          />

          <Divider sx={{ mb: 4, borderColor: '#E0E0E0' }} />

          {carregandoTurma ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                <CircularProgress aria-label="Carregando turma" />
              </Box>
          ) : editando && !turmaCarregada ? (
              <Alert severity="error">
                {errorMessage || 'Não foi possível carregar os dados da turma.'}
                <Button onClick={() => navigate(-1)} sx={{ ml: 1 }}>
                  Voltar
                </Button>
              </Alert>
          ) : (
              <form onSubmit={handleSubmit}>
                {/* 01. DADOS DA TURMA */}
                <Box sx={{ mb: 4 }}>
                  <SectionHeader number="01" title="Dados da Turma" />

                  <Grid container spacing={2}>
                    <Grid size={12}>
                      <Typography
                          variant="caption"
                          sx={{ fontWeight: 700, color: '#666' }}
                      >
                        NOME DA TURMA
                      </Typography>

                      <TextField
                          required
                          fullWidth
                          variant="outlined"
                          size="small"
                          placeholder="EX: Turma 2026.1 - Algoritmos I"
                          value={nomeTurma}
                          onChange={(e) => {
                            setNomeTurma(e.target.value);
                            limparErroCampo('nome');
                          }}
                          error={Boolean(fieldErrors.nome)}
                          helperText={fieldErrors.nome}
                          sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography
                          variant="caption"
                          sx={{ fontWeight: 700, color: '#666' }}
                      >
                        NOME DA DISCIPLINA
                      </Typography>

                      <TextField
                          required
                          fullWidth
                          size="small"
                          placeholder="EX: Algoritmos e Programação I"
                          value={nomeDisciplina}
                          onChange={(e) => {
                            setNomeDisciplina(e.target.value);
                            limparErroCampo('nomeDisciplina');
                          }}
                          error={Boolean(fieldErrors.nomeDisciplina)}
                          helperText={fieldErrors.nomeDisciplina}
                          sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography
                          variant="caption"
                          sx={{ fontWeight: 700, color: '#666' }}
                      >
                        CARGA HORÁRIA (HORAS)
                      </Typography>

                      <TextField
                          required
                          fullWidth
                          type="number"
                          slotProps={{ htmlInput: { min: 1, step: 1 } }}
                          size="small"
                          placeholder="60"
                          value={cargaHoraria}
                          onChange={(e) => {
                            const valor = e.target.value;

                            if (valor === '' || Number(valor) >= 0) {
                              setCargaHoraria(valor);
                            }

                            limparErroCampo('cargaHoraria');
                          }}
                          error={Boolean(fieldErrors.cargaHoraria)}
                          helperText={fieldErrors.cargaHoraria}
                          sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography
                          variant="caption"
                          sx={{ fontWeight: 700, color: '#666' }}
                      >
                        DATA DE INÍCIO
                      </Typography>

                      <TextField
                          required
                          type="date"
                          fullWidth
                          size="small"
                          value={dataInicio}
                          onChange={(e) => {
                            setDataInicio(e.target.value);
                            limparErroCampo('dataInicioPeriodo');
                          }}
                          error={Boolean(fieldErrors.dataInicioPeriodo)}
                          helperText={fieldErrors.dataInicioPeriodo}
                          sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography
                          variant="caption"
                          sx={{ fontWeight: 700, color: '#666' }}
                      >
                        DATA DE FIM
                      </Typography>

                      <TextField
                          required
                          type="date"
                          fullWidth
                          size="small"
                          value={dataFim}
                          onChange={(e) => {
                            setDataFim(e.target.value);
                            limparErroCampo('dataFimPeriodo');
                          }}
                          error={Boolean(fieldErrors.dataFimPeriodo)}
                          helperText={fieldErrors.dataFimPeriodo}
                          sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                      />
                    </Grid>
                  </Grid>
                </Box>

                {/* 02. FÓRMULA DE NOTAS */}
                <Box sx={{ mb: 4 }}>
                  <SectionHeader number="02" title="Fórmula de notas" />

                  <FormulaNotasCard
                      modeloBase={modeloBase}
                      pesos={pesos}
                      modelosDisponiveis={modelosDisponiveis}
                      onModeloBaseChange={handleModeloBaseChange}
                      onPesoChange={handleAlterarPeso}
                  />
                </Box>

                {/* 03. AUTOAVALIAÇÃO E AVALIAÇÃO POR PARES */}
                <Box sx={{ mb: 4 }}>
                  <SectionHeader
                      number="03"
                      title="Autoavaliação e Avaliação por Pares"
                  />

                  <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mb: 2,
                      }}
                  >
                    <Typography
                        variant="body1"
                        sx={{ fontWeight: 700, color: '#1B2A4A' }}
                    >
                      Autoavaliação Pessoal
                    </Typography>

                    <Switch
                        checked={autoavaliacao}
                        onChange={(e) => setAutoavaliacao(e.target.checked)}
                        color="primary"
                    />
                  </Box>

                  <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                  >
                    <Typography
                        variant="body1"
                        sx={{ fontWeight: 700, color: '#1B2A4A' }}
                    >
                      Avaliação por Pares
                    </Typography>

                    <Switch
                        checked={avaliacaoPares}
                        onChange={(e) => setAvaliacaoPares(e.target.checked)}
                        color="primary"
                    />
                  </Box>
                </Box>

                {/* BOTÕES DE AÇÃO */}
                <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: 2,
                      mt: 5,
                    }}
                >
                  <Button
                      variant="outlined"
                      onClick={() => navigate(-1)}
                      disabled={loading}
                      sx={{
                        borderRadius: 2,
                        px: 4,
                        py: 1,
                        textTransform: 'none',
                        fontWeight: 700,
                        borderColor: '#0066B3',
                        color: '#0066B3',
                      }}
                  >
                    Cancelar
                  </Button>

                  <Button
                      type="submit"
                      variant="contained"
                      // ALTERAÇÃO: botão bloqueado sem modelo base
                      disabled={!modeloBase || somaPesos !== 100 || loading}
                      sx={{
                        borderRadius: 2,
                        px: 4,
                        py: 1,
                        textTransform: 'none',
                        fontWeight: 700,
                        backgroundColor: '#0066B3',
                      }}
                  >
                    {loading ? (
                        <CircularProgress size={24} color="inherit" />
                    ) : editando ? (
                        'Salvar alterações'
                    ) : (
                        'Criar'
                    )}
                  </Button>
                </Box>
              </form>
          )}
        </Paper>

        {/* Feedback de erro */}
        <Snackbar
            open={Boolean(errorMessage)}
            autoHideDuration={6000}
            onClose={() => setErrorMessage('')}
        >
          <Alert severity="error" onClose={() => setErrorMessage('')}>
            {errorMessage}
          </Alert>
        </Snackbar>
      </Container>
  );
};
