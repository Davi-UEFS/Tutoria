import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Snackbar,
  Alert,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  List, ListItemButton, ListItemText, Chip, FormControlLabel, Switch
} from '@mui/material';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import SaveIcon from '@mui/icons-material/Save';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import {
  AlunoChamadaCard,
  type AlunoChamada,
  type CargoDisponivel,
} from '../components/AlunoChamadaCard';
import { CamposSessao } from '../../sessoes/components/CamposSessao';

// Hooks do TanStack Query
import { useBuscarPapeis } from '../../../shared/hooks/query/useBuscarPapeis';
import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useBuscarProblemasDaTurma } from '../../../shared/hooks/query/useBuscarProblemasDaTurma';
import { useBuscarTodasSessoesDaTurma } from '../../../shared/hooks/query/useBuscarTodasSessoesDaTurma';
import { useHistoricoSessoesDaTurma } from '../../../shared/hooks/query/useHistoricoSessoesDaTurma';
import { obterNumeroSessaoNaTurma } from '../../../shared/utils/numeroSessao';

import { useCriarSessao } from '../../../shared/hooks/create/useCriarSessao';
import { useAtualizarSessao } from '../../../shared/hooks/update/useAtualizarSessao';
import { useSalvarChamada } from '../../../shared/hooks/update/useSalvarChamada';
import { useBuscarProgressoAvaliacoes } from '../../../shared/hooks/query/useBuscarProgressoAvaliacoes';
import { useAtualizarLiberacaoAvaliacoes } from '../../../shared/hooks/update/useAtualizarLiberacaoAvaliacoes';

import '../../turmas/pages/SalaGeralPage.css';
import { TurmaNavegacao } from '../../turmas/components/TurmaNavegacao';
import { extrairMensagemErro } from '../../../shared/utils/extrairMensagemErro.ts';
import { formatarDataPlanejada, formatarHorarioLocal } from '../../../shared/utils/dataHora';
import PaginationComponent from '../../../shared/components/PaginationComponent';

const obterDataAtual = (): string => {
  const agora = new Date();
  return [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, '0'),
    String(agora.getDate()).padStart(2, '0'),
  ].join('-');
};

const normalizarData = (data: string): string => data.slice(0, 10);

const sessaoEstaConcluida = (status: string): boolean =>
  status === 'CONCLUIDA' || status === 'FINALIZADA';

export const ChamadaPage: React.FC = () => {
  const navigate = useNavigate();
  const { turmaId, sessaoId: paramSessaoId } = useParams<{ sessaoId?: string; turmaId?: string }>();
  const [searchParams] = useSearchParams();

  const currentTurmaId = turmaId || '';
  const sessaoIdDaRota = paramSessaoId || searchParams.get('sessaoId') || '';

  const [alunos, setAlunos] = useState<AlunoChamada[]>([]);
  const [chamadaRealizada, setChamadaRealizada] = useState<boolean>(false);
  const [dataHoraFormatada, setDataHoraFormatada] = useState<string>('');
  const [statusSalvamento, setStatusSalvamento] = useState<'ocioso' | 'pendente' | 'salvando' | 'salvo' | 'erro'>('ocioso');
  const [turmaIdSessao, setTurmaIdSessao] = useState<string>(currentTurmaId);
  const temAlteracaoPendenteRef = useRef(false);
  // Estados de Dialogs e Formulários
  const [confirmarFinalizacao, setConfirmarFinalizacao] = useState<boolean>(false);
  const [sessaoCriacao, setSessaoCriacao] = useState<boolean>(false);
  const [problemaId, setProblemaId] = useState<string>('');
  const [fazAutoavaliacao, setFazAutoavaliacao] = useState<boolean>(false);
  const [fazAvaliacaoPar, setFazAvaliacaoPar] = useState<boolean>(false);
  const [modeloAvaliacao, setModeloAvaliacao] = useState<'RUBRICAS' | 'DIRETA'>('RUBRICAS');
  const [dataPlanejada, setDataPlanejada] = useState('');
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);

  // Histórico
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [paginaHistorico, setPaginaHistorico] = useState(0);
  const tamanhoPaginaHistorico = 10;
  const [reabrindoId, setReabrindoId] = useState<string | null>(null);

  // Snackbar
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Queries TanStack Query
  const { data: papeis = [], isLoading: carregandoPapeis } = useBuscarPapeis();
  const { data: turma, error: erroTurma } = useBuscarTurmaPorId(currentTurmaId);
  const { data: problemas = [] } = useBuscarProblemasDaTurma(currentTurmaId);
  const {
    data: sessoesTurma = [],
    isLoading: carregandoSessoesTurma,
    isFetching: atualizandoSessoesTurma,
  } = useBuscarTodasSessoesDaTurma(currentTurmaId);
  const sessaoEmAndamento = useMemo(() => {
    return sessoesTurma.find((s) => s.status === 'EM_ANDAMENTO');
  }, [sessoesTurma]);
  const sessaoSelecionada = useMemo(() => {
    if (sessaoIdDaRota) {
      return sessoesTurma.find((sessao) => sessao.id === sessaoIdDaRota);
    }
    return sessaoEmAndamento;
  }, [sessaoIdDaRota, sessoesTurma, sessaoEmAndamento]);
  const sessaoAtivaId = sessaoIdDaRota || sessaoEmAndamento?.id || '';

  const { data: dadosChamada, isLoading: carregandoChamada } = useBuscarChamada(
    sessaoAtivaId,
    Boolean(sessaoAtivaId)
  );
  const progressoAvaliacoesQuery = useBuscarProgressoAvaliacoes(
    sessaoAtivaId,
    Boolean(sessaoAtivaId),
    sessaoSelecionada?.status === 'EM_ANDAMENTO',
  );

  // Histórico paginado
  const { data: historicoPaginado, isLoading: carregandoHistorico } = useHistoricoSessoesDaTurma(
    currentTurmaId,
    paginaHistorico,
    tamanhoPaginaHistorico,
    obterDataAtual(),
    historicoAberto && Boolean(currentTurmaId)
  );

  // Mutações
  const criarSessaoMutation = useCriarSessao();
  const atualizarSessaoMutation = useAtualizarSessao();
  const salvarChamadaMutation = useSalvarChamada();
  const atualizarLiberacaoAvaliacoes = useAtualizarLiberacaoAvaliacoes();

  const autoavaliacaoTurma = turma?.autoavaliacao ?? false;
  const avaliacaoParesTurma = turma?.avaliacaoPares ?? false;
  const acoesDesabilitadas = turma?.ativa !== true;

  // Sincroniza dados da chamada quando `dadosChamada` muda
  useEffect(() => {
    // Não sobrescreve a tela enquanto o professor ainda tem cliques pendentes de envio
    if (!dadosChamada || temAlteracaoPendenteRef.current) return;

    setChamadaRealizada(Boolean(dadosChamada.horarioChamadaRealizada));
    setTurmaIdSessao(dadosChamada.turmaId || currentTurmaId);

    const dataFormatada = formatarDataPlanejada(dadosChamada.dataPlanejada);
    const horarioFormatado = formatarHorarioLocal(dadosChamada.horarioChamadaRealizada);
    setDataHoraFormatada(
      horarioFormatado
        ? `${dataFormatada} · ${horarioFormatado}`
        : `${dataFormatada} · Chamada não registrada`
    );

    const alunosMapeados: AlunoChamada[] = dadosChamada.participacoes.map((item) => {
      const papelEncontrado = papeis.find((p) => p.id === item.papelId);
      return {
        id: item.alunoId,
        inscricaoAtiva: item.inscricaoAtiva,
        participacaoId: item.participacaoId ?? null,
        nome: item.nome,
        fotoUrl: item.fotoPerfilUrl || undefined,
        presente: item.presente,
        faltaJustificada: item.faltaJustificada === true,
        cargo: item.papelNome ?? papelEncontrado?.nome ?? 'Nenhum',
        papelId: item.papelId ?? null,
        tags: item.observacaoIndividual
          ? item.observacaoIndividual.split(',').map((t) => t.trim()).filter(Boolean)
          : [],
      };
    });

    setAlunos(alunosMapeados);
  }, [dadosChamada, papeis, currentTurmaId]);

  // Identificação de sessão planejada para hoje.
  const dataAtual = obterDataAtual();
  const sessaoConcluidaHoje = useMemo(() => {
    return sessoesTurma.find((s) => normalizarData(s.dataPlanejada) === dataAtual && sessaoEstaConcluida(s.status));
  }, [sessoesTurma, dataAtual]);

  const planejadaParaHoje = useMemo(() => {
    return sessoesTurma.find((s) => normalizarData(s.dataPlanejada) === dataAtual && s.status === 'PLANEJADA');
  }, [sessoesTurma, dataAtual]);

  const numeroSessao = useMemo(() => {
    if (!sessaoSelecionada) return 0;
    return obterNumeroSessaoNaTurma(sessoesTurma, sessaoSelecionada.id) ?? 0;
  }, [sessoesTurma, sessaoSelecionada]);

  const cargosDisponiveis: CargoDisponivel[] = useMemo(() => [
    { id: null, nome: 'Nenhum' },
    ...papeis.map((papel) => ({ id: papel.id, nome: papel.nome })),
  ], [papeis]);

  const handleUpdateAluno = (alunoAtualizado: AlunoChamada) => {
    if (acoesDesabilitadas) return;
    temAlteracaoPendenteRef.current = true;
    setStatusSalvamento('salvando');
    setAlunos((prev) => prev.map((a) => (a.id === alunoAtualizado.id ? alunoAtualizado : a)));
  };

  const handleAtualizarLiberacao = async (
    tipo: 'autoavaliacao' | 'pares',
    aberta: boolean,
  ) => {
    const progresso = progressoAvaliacoesQuery.data;
    if (!sessaoAtivaId || !progresso || acoesDesabilitadas) return;

    try {
      await atualizarLiberacaoAvaliacoes.mutateAsync({
        sessaoId: sessaoAtivaId,
        dados: {
          autoavaliacaoAberta: tipo === 'autoavaliacao' ? aberta : progresso.autoavaliacaoAberta,
          avaliacaoParesAberta: tipo === 'pares' ? aberta : progresso.avaliacaoParesAberta,
        },
      });
      setSnackbar({
        open: true,
        message: aberta ? 'Avaliação liberada para os alunos.' : 'Avaliação encerrada para os alunos.',
        severity: 'success',
      });
    } catch (error: unknown) {
      setSnackbar({
        open: true,
        message: extrairMensagemErro(error, 'Não foi possível atualizar a liberação das avaliações.'),
        severity: 'error',
      });
    }
  };

  useEffect(() => {
    const idSessaoAtiva = sessaoAtivaId;
    if (!temAlteracaoPendenteRef.current || !idSessaoAtiva || !chamadaRealizada || acoesDesabilitadas) {
      return;
    }

    const timer = setTimeout(async () => {
      if (!temAlteracaoPendenteRef.current) return;

      try {
        temAlteracaoPendenteRef.current = false;
        setStatusSalvamento('salvando');

        await salvarChamadaMutation.mutateAsync({
          sessaoId: idSessaoAtiva,
          participacoes: alunos.filter(aluno => aluno.inscricaoAtiva !== false).map((aluno) => ({
            alunoId: aluno.id,
            presente: aluno.presente,
            faltaJustificada: !aluno.presente && aluno.faltaJustificada,
            papelId: aluno.papelId,
            observacaoIndividual: aluno.tags.length > 0 ? aluno.tags.join(', ') : null,
          })),
        });

        setChamadaRealizada(true);

        if (!temAlteracaoPendenteRef.current) {
          setStatusSalvamento('salvo');
        }
      } catch (error: unknown) {
        if (!temAlteracaoPendenteRef.current) {
          setStatusSalvamento('erro');
        }
        setSnackbar({
          open: true,
          message: extrairMensagemErro(error, 'Erro ao atualizar chamada automaticamente.'),
          severity: 'error',
        });
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [alunos, sessaoAtivaId, chamadaRealizada, salvarChamadaMutation, acoesDesabilitadas]);

  const handleSalvarChamada = async (): Promise<boolean> => {
    const idSessaoAtiva = sessaoAtivaId;
    if (acoesDesabilitadas) return false;
    if (!idSessaoAtiva) {
      setSnackbar({ open: true, message: 'Nenhuma sessão informada ou em andamento.', severity: 'info' });
      return false;
    }

    if (chamadaRealizada && alunos.every(aluno => aluno.inscricaoAtiva === false)) return true;

    try {
      temAlteracaoPendenteRef.current = false;
      setStatusSalvamento('salvando');
      await salvarChamadaMutation.mutateAsync({
        sessaoId: idSessaoAtiva,
        participacoes: alunos.filter(aluno => aluno.inscricaoAtiva !== false).map((aluno) => ({
          alunoId: aluno.id,
          presente: aluno.presente,
          faltaJustificada: !aluno.presente && aluno.faltaJustificada,
          papelId: aluno.papelId,
          observacaoIndividual: aluno.tags.length > 0 ? aluno.tags.join(', ') : null,
        })),
      });

      setChamadaRealizada(true);
      if (!temAlteracaoPendenteRef.current) {
        setStatusSalvamento('salvo');
      }
      setSnackbar({
        open: true,
        message: chamadaRealizada ? 'Chamada atualizada com sucesso!' : 'Chamada registrada com sucesso!',
        severity: 'success',
      });
      return true;
    } catch (error: unknown) {
      if (!temAlteracaoPendenteRef.current) {
        setStatusSalvamento('erro');
      }
      setSnackbar({
        open: true,
        message: extrairMensagemErro(error, 'Erro ao salvar chamada no servidor.'),
        severity: 'error',
      });
      return false;
    }
  };

  const onClickCriarOuAbrir = async () => {
    if (!currentTurmaId || acoesDesabilitadas) return;

    if (sessaoEmAndamento) {
      setSnackbar({ open: true, message: 'Já existe uma sessão em andamento nesta turma.', severity: 'info' });
      return;
    }

    if (sessaoConcluidaHoje) {
      try {
        await atualizarSessaoMutation.mutateAsync({
          sessao: sessaoConcluidaHoje.id,
          problema: sessaoConcluidaHoje.problemaId,
          dataPlanejada: normalizarData(sessaoConcluidaHoje.dataPlanejada),
          status: 'EM_ANDAMENTO',
          autoavaliacao: sessaoConcluidaHoje.autoavaliacao,
          avaliacaoPares: sessaoConcluidaHoje.avaliacaoPares,
        });
        setSnackbar({ open: true, message: 'Sessão de hoje reaberta com sucesso!', severity: 'success' });
        return;
      } catch (error: unknown) {
        setSnackbar({ open: true, message: extrairMensagemErro(error, 'Erro ao reabrir sessão de hoje.'), severity: 'error' });
        return;
      }
    }

    if (planejadaParaHoje) {
      try {
        await atualizarSessaoMutation.mutateAsync({
          sessao: planejadaParaHoje.id,
          problema: planejadaParaHoje.problemaId,
          dataPlanejada: normalizarData(planejadaParaHoje.dataPlanejada),
          status: 'EM_ANDAMENTO',
          autoavaliacao: planejadaParaHoje.autoavaliacao,
          avaliacaoPares: planejadaParaHoje.avaliacaoPares,
        });
        return;
      } catch (error: unknown) {
        setSnackbar({ open: true, message: extrairMensagemErro(error, 'Erro ao abrir sessão planejada.'), severity: 'error' });
        return;
      }
    }

    setFazAutoavaliacao(autoavaliacaoTurma);
    setFazAvaliacaoPar(avaliacaoParesTurma);
    setModeloAvaliacao('RUBRICAS');
    setProblemaId('');
    setDataPlanejada(dataAtual);
    setErroFormulario(null);
    setSessaoCriacao(true);
  };

  const handleCriarSessao = async () => {
    if (acoesDesabilitadas) return;
    if (!problemaId || !dataPlanejada) {
      setErroFormulario('Selecione o problema e a data planejada.');
      return;
    }
    if (dataPlanejada < dataAtual) {
      setErroFormulario('Para criar uma sessão agora, escolha a data de hoje ou uma data futura.');
      return;
    }

    try {
      const problemaSelecionado = problemas.find((p) => p.id === problemaId);
      if (problemaSelecionado) {
        const dataInicio = normalizarData(problemaSelecionado.dataInicio);
        const dataFim = normalizarData(problemaSelecionado.dataFim);

        if (dataPlanejada < dataInicio || dataPlanejada > dataFim) {
          const dataInicioFmt = dataInicio.split('-').reverse().join('/');
          const dataFimFmt = dataFim.split('-').reverse().join('/');
          setErroFormulario(`A data planejada deve estar dentro do período do problema (entre ${dataInicioFmt} e ${dataFimFmt}).`);
          return;
        }
      }

      await criarSessaoMutation.mutateAsync({
        problema: problemaId,
        dataPlanejada,
        status: dataPlanejada === dataAtual ? 'EM_ANDAMENTO' : 'PLANEJADA',
        autoavaliacao: fazAutoavaliacao,
        avaliacaoPares: fazAvaliacaoPar,
        modeloAvaliacao,
      });

      setSessaoCriacao(false);
      setProblemaId('');
      if (dataPlanejada !== dataAtual) {
        setSnackbar({ open: true, message: `Sessão planejada para ${formatarDataPlanejada(dataPlanejada)}. Ela não foi aberta agora.`, severity: 'info' });
      }
    } catch (error: unknown) {
      setErroFormulario(extrairMensagemErro(error, 'Ocorreu um erro ao criar a sessão.'));
    }
  };

  const handleFinalizarSessao = async () => {
    if (acoesDesabilitadas) return;
    const idSessaoAtiva = sessaoAtivaId;

    // Obtemos o objeto da sessão diretamente da listagem geral de sessões da turma (`sessoesTurma`), onde o problemaId está presente
    const sessaoObj = sessoesTurma.find((s) => s.id === idSessaoAtiva) || sessaoEmAndamento;

    if (!sessaoObj || !currentTurmaId) {
      setSnackbar({ open: true, message: 'Não foi possível identificar a sessão ou a turma.', severity: 'error' });
      return;
    }

    const chamadaSalva = await handleSalvarChamada();
    if (!chamadaSalva) return;

    try {
      await atualizarSessaoMutation.mutateAsync({
        sessao: sessaoObj.id,
        problema: sessaoObj.problemaId,
        dataPlanejada: sessaoObj.dataPlanejada,
        status: 'CONCLUIDA',
        autoavaliacao: sessaoObj.autoavaliacao,
        avaliacaoPares: sessaoObj.avaliacaoPares,
      });

      setConfirmarFinalizacao(false);
      setSnackbar({ open: true, message: 'Chamada salva e sessão finalizada com sucesso!', severity: 'success' });
      navigate(`/turmas/${currentTurmaId}/sessoes`);
    } catch (error: unknown) {
      setSnackbar({
        open: true,
        message: extrairMensagemErro(error, 'Não foi possível finalizar a sessão.'),
        severity: 'error',
      });
    }
  };

  const handleIniciarAvaliacao = async () => {
    if (acoesDesabilitadas) return;
    const idSessaoAtiva = sessaoAtivaId;
    if (!idSessaoAtiva) {
      setSnackbar({ open: true, message: 'Inicie a avaliação a partir de uma sessão ativa.', severity: 'info' });
      return;
    }

    const salvou = await handleSalvarChamada();
    if (salvou) {
      const idTurma = turmaIdSessao || currentTurmaId;
      if (idTurma) {
        navigate(`/turmas/${idTurma}/sessoes/${idSessaoAtiva}/avaliacao`);
      } else {
        setSnackbar({ open: true, message: 'Não foi possível identificar a turma para abrir a avaliação.', severity: 'error' });
      }
    }
  };

  const handleIrParaRevisao = async () => {
    if (acoesDesabilitadas) return;
    const idSessaoAtiva = sessaoAtivaId;
    if (!idSessaoAtiva) return;

    const salvou = await handleSalvarChamada();
    if (salvou) {
      const idTurma = turmaIdSessao || currentTurmaId;
      if (idTurma) {
        navigate(`/turmas/${idTurma}/sessoes/${idSessaoAtiva}/revisao`);
      }
    }
  };

  const handleReabrirSessao = async (sessaoIdSelecionada: string) => {
    if (!currentTurmaId || reabrindoId || acoesDesabilitadas) return;
    setReabrindoId(sessaoIdSelecionada);

    try {
      if (sessaoEmAndamento) {
        setHistoricoAberto(false);
        setSnackbar({ open: true, message: 'Já existe uma sessão em andamento nesta turma.', severity: 'error' });
        return;
      }

      const sessaoOriginal = sessoesTurma.find((s) => s.id === sessaoIdSelecionada);
      if (!sessaoOriginal) {
        throw new Error('A sessão selecionada não foi encontrada.');
      }

      const dataSessao = normalizarData(sessaoOriginal.dataPlanejada);
      await atualizarSessaoMutation.mutateAsync({
        sessao: sessaoOriginal.id,
        problema: sessaoOriginal.problemaId,
        dataPlanejada: dataSessao,
        status: 'EM_ANDAMENTO',
        autoavaliacao: sessaoOriginal.autoavaliacao,
        avaliacaoPares: sessaoOriginal.avaliacaoPares,
      });

      setHistoricoAberto(false);
      setSnackbar({ open: true, message: 'Sessão reaberta com sucesso!', severity: 'success' });
    } catch (error: unknown) {
      setSnackbar({
        open: true,
        message: extrairMensagemErro(error, 'Não foi possível reabrir a sessão.'),
        severity: 'error',
      });
    } finally {
      setReabrindoId(null);
    }
  };

  const carregandoGlobal = carregandoPapeis || carregandoSessoesTurma || atualizandoSessoesTurma ||
    (Boolean(sessaoAtivaId) && carregandoChamada);

  return (
    <div className="sala">
      <div className="sala__conteudo">
        <TurmaNavegacao turmaId={currentTurmaId} />
        {erroTurma instanceof Error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            Não foi possível verificar se a turma está ativa. As alterações estão bloqueadas. {erroTurma.message}
          </Alert>
        )}
        {turma && !turma.ativa && (
          <Alert severity="info" sx={{ mt: 2 }}>Turma inativa: chamada, avaliação e alterações na sessão estão desabilitadas.</Alert>
        )}

        <Box sx={{ mt: 3 }}>
          {carregandoGlobal ? (
            <Box display="flex" justifyContent="center" py={6}>
              <CircularProgress sx={{ color: 'var(--tutoria-link, #0066B3)' }} />
            </Box>
          ) : sessaoAtivaId ? (
            <>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: (theme) => theme.palette.secondary.main }}>
                    {numeroSessao > 0 ? `Sessão ${numeroSessao}` : 'Sessão de Tutoria'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {dataHoraFormatada}
                  </Typography>
                  {sessaoSelecionada && <Typography variant="body2" color="text.secondary">
                    Modelo de avaliação: {sessaoSelecionada.modeloAvaliacao === 'DIRETA' ? 'Avaliação direta' : 'Avaliação por rubricas'}
                  </Typography>}
                  {statusSalvamento !== 'ocioso' && (
                    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mt: 0.5 }}>
                      <Chip
                        size="small"
                        variant="outlined"
                        role="status"
                        aria-live="polite"
                        color={
                          statusSalvamento === 'erro'
                            ? 'error'
                            : statusSalvamento === 'salvo'
                              ? 'success'
                              : statusSalvamento === 'pendente'
                                ? 'warning'
                                : 'info'
                        }
                        label={
                          statusSalvamento === 'erro'
                            ? 'Não foi possível salvar'
                            : statusSalvamento === 'salvo'
                              ? 'Salvo'
                              : statusSalvamento === 'pendente'
                                ? 'Alterações pendentes'
                                : 'Salvando…'
                        }
                      />
                      {statusSalvamento === 'erro' && (
                        <Button
                          size="small"
                          disabled={salvarChamadaMutation.isPending || acoesDesabilitadas}
                          onClick={() => void handleSalvarChamada()}
                          sx={{ minWidth: 0, textTransform: 'none' }}
                        >
                          Tentar novamente
                        </Button>
                      )}
                    </Stack>
                  )}
                </Box>

                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Button
                    variant="outlined"
                    startIcon={salvarChamadaMutation.isPending ? <CircularProgress size={18} /> : <SaveIcon />}
                    onClick={handleSalvarChamada}
                    disabled={salvarChamadaMutation.isPending || acoesDesabilitadas}
                    sx={{
                      borderColor: 'var(--tutoria-link, #0066B3)',
                      color: 'var(--tutoria-link, #0066B3)',
                      textTransform: 'none',
                      fontWeight: 700,
                      borderRadius: 2.5,
                      px: 2.5,
                      py: 1.2,
                      '&:hover': { borderColor: 'var(--tutoria-link, #004C87)', backgroundColor: 'var(--tutoria-fundo-info, #F0F7FF)' },
                    }}
                  >
                    {salvarChamadaMutation.isPending
                      ? chamadaRealizada ? 'Atualizando...' : 'Salvando...'
                      : chamadaRealizada ? 'Atualizar chamada' : 'Salvar chamada'}
                  </Button>

                  <Button
                    variant="contained"
                    startIcon={<AssignmentTurnedInIcon />}
                    onClick={handleIniciarAvaliacao}
                    disabled={salvarChamadaMutation.isPending || acoesDesabilitadas}
                    sx={{
                      backgroundColor: 'var(--tutoria-botao-secundario, #FF5722)',
                      color: '#FFFFFF',
                      textTransform: 'none',
                      fontWeight: 700,
                      borderRadius: 2.5,
                      px: 2.5,
                      py: 1.2,
                      boxShadow: 'none',
                      '&:hover': { backgroundColor: 'var(--tutoria-botao-secundario-hover, #E64A19)', boxShadow: 'none' },
                    }}
                  >
                    Avaliações
                  </Button>
                </Stack>
              </Box>

              {progressoAvaliacoesQuery.isError && !progressoAvaliacoesQuery.data && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  Não foi possível carregar o progresso das avaliações.
                </Alert>
              )}
              {progressoAvaliacoesQuery.data && (
                <Box sx={{ mb: 3, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                  <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                    Avaliações dos alunos
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 1.5 }}>
                    {progressoAvaliacoesQuery.data.autoavaliacaoHabilitada && (
                      <FormControlLabel
                        label={progressoAvaliacoesQuery.data.autoavaliacaoAberta
                          ? 'Autoavaliação liberada'
                          : 'Liberar autoavaliação'}
                        control={
                          <Switch
                            checked={progressoAvaliacoesQuery.data.autoavaliacaoAberta}
                            onChange={(_, checked) => void handleAtualizarLiberacao('autoavaliacao', checked)}
                            disabled={
                              acoesDesabilitadas ||
                              sessaoSelecionada?.status !== 'EM_ANDAMENTO' ||
                              atualizarLiberacaoAvaliacoes.isPending
                            }
                            inputProps={{ 'aria-label': 'Liberar autoavaliação para os alunos' }}
                          />
                        }
                      />
                    )}
                    {progressoAvaliacoesQuery.data.avaliacaoParesHabilitada && (
                      <FormControlLabel
                        label={progressoAvaliacoesQuery.data.avaliacaoParesAberta
                          ? 'Avaliação por pares liberada'
                          : 'Liberar avaliação por pares'}
                        control={
                          <Switch
                            checked={progressoAvaliacoesQuery.data.avaliacaoParesAberta}
                            onChange={(_, checked) => void handleAtualizarLiberacao('pares', checked)}
                            disabled={
                              acoesDesabilitadas ||
                              sessaoSelecionada?.status !== 'EM_ANDAMENTO' ||
                              atualizarLiberacaoAvaliacoes.isPending
                            }
                            inputProps={{ 'aria-label': 'Liberar avaliação por pares para os alunos' }}
                          />
                        }
                      />
                    )}
                  </Stack>
                  <Stack direction="row" flexWrap="wrap" gap={1}>
                    {progressoAvaliacoesQuery.data.autoavaliacaoHabilitada && (
                      <Chip
                        size="small"
                        label={`Autoavaliações: ${progressoAvaliacoesQuery.data.alunos.filter(aluno => aluno.autoavaliacaoEnviada).length} de ${progressoAvaliacoesQuery.data.alunos.length}`}
                        color="primary"
                        variant="outlined"
                      />
                    )}
                    {progressoAvaliacoesQuery.data.avaliacaoParesHabilitada && (
                      <Chip
                        size="small"
                        label={`Avaliações por pares completas: ${progressoAvaliacoesQuery.data.alunos.filter(aluno => aluno.avaliacoesParesEnviadas === aluno.totalAvaliacoesPares).length} de ${progressoAvaliacoesQuery.data.alunos.length}`}
                        color="primary"
                        variant="outlined"
                      />
                    )}
                  </Stack>
                  {progressoAvaliacoesQuery.isError && (
                    <Alert severity="warning" sx={{ mt: 1.5 }}>
                      Não foi possível atualizar o progresso das avaliações. Tente novamente mais tarde.
                    </Alert>
                  )}
                </Box>
              )}

              {alunos.length > 0 ? (
                alunos.map((aluno) => (
                  <Box key={aluno.id}>
                    <AlunoChamadaCard
                      aluno={aluno}
                      cargosDisponiveis={cargosDisponiveis}
                      papeisIndisponiveis={alunos
                        .filter((outroAluno) => outroAluno.id !== aluno.id)
                        .map((outroAluno) => outroAluno.papelId)
                        .filter((papelId): papelId is string => papelId !== null)}
                      onUpdateAluno={handleUpdateAluno}
                      bloqueado={acoesDesabilitadas}
                    />
                    {aluno.presente && progressoAvaliacoesQuery.data && (
                      <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: -1, mb: 2 }}>
                        {progressoAvaliacoesQuery.data.autoavaliacaoHabilitada && (
                          <Chip
                            size="small"
                            label={progressoAvaliacoesQuery.data.alunos.find(item => item.alunoId === aluno.id)?.autoavaliacaoEnviada
                              ? 'Autoavaliação enviada'
                              : 'Autoavaliação pendente'}
                            color={progressoAvaliacoesQuery.data.alunos.find(item => item.alunoId === aluno.id)?.autoavaliacaoEnviada
                              ? 'success'
                              : 'default'}
                            variant="outlined"
                          />
                        )}
                        {progressoAvaliacoesQuery.data.avaliacaoParesHabilitada && (() => {
                          const progresso = progressoAvaliacoesQuery.data.alunos.find(item => item.alunoId === aluno.id);
                          if (!progresso) return null;
                          return (
                            <Chip
                              size="small"
                              label={`Pares: ${progresso.avaliacoesParesEnviadas}/${progresso.totalAvaliacoesPares}`}
                              color={progresso.avaliacoesParesEnviadas === progresso.totalAvaliacoesPares ? 'success' : 'default'}
                              variant="outlined"
                            />
                          );
                        })()}
                      </Stack>
                    )}
                  </Box>
                ))
              ) : (
                <Alert severity="info">
                  Nenhum aluno encontrado para a chamada desta sessão.
                </Alert>
              )}

              {sessaoSelecionada && (
                sessaoSelecionada.status === 'EM_ANDAMENTO' ||
                sessaoEstaConcluida(sessaoSelecionada.status)
              ) && (
                <Button
                  fullWidth
                  variant="contained"
                  onClick={handleIrParaRevisao}
                  disabled={salvarChamadaMutation.isPending || atualizarSessaoMutation.isPending || acoesDesabilitadas}
                  sx={{
                    mt: 3,
                    backgroundColor: '#D32F2F',
                    color: '#FFFFFF',
                    textTransform: 'none',
                    fontWeight: 700,
                    borderRadius: 2.5,
                    py: 1.2,
                    '&:hover': { backgroundColor: '#B71C1C' },
                  }}
                >
                  Encerrar avaliação e revisar notas
                </Button>
              )}
            </>
          ) : (
            <Stack
              spacing={2}
              sx={{
                width: '100%',
                maxWidth: '1100px',
                margin: '0 auto',
                mt: 4,
                px: 2,
                alignItems: 'stretch',
              }}
            >
              <Button
                fullWidth
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                onClick={onClickCriarOuAbrir}
                disabled={acoesDesabilitadas}
                sx={{
                  borderRadius: '15px',
                  height: '42px',
                  textTransform: 'none',
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 500,
                  fontSize: '14px',
                }}
              >
                {sessaoConcluidaHoje
                  ? 'Reabrir sessão de hoje'
                  : planejadaParaHoje
                    ? 'Abrir sessão planejada'
                    : 'Criar Sessão Agora'}
              </Button>

              <Button
                fullWidth
                variant="outlined"
                color="primary"
                onClick={() => setHistoricoAberto(true)}
                disabled={acoesDesabilitadas}
                sx={{
                  borderRadius: '15px',
                  height: '42px',
                  textTransform: 'none',
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 500,
                  fontSize: '14px',
                }}
              >
                Abrir sessão anterior
              </Button>

              <Typography
                sx={{
                  textAlign: 'center',
                  color: 'var(--tutoria-texto-secundario, #7c8a9c)',
                  fontFamily: "'Poppins', sans-serif",
                }}
              >
                {sessaoConcluidaHoje
                  ? 'A sessão de hoje já foi concluída. Deseja reabri-la?'
                  : planejadaParaHoje
                    ? 'Há uma sessão planejada para hoje!'
                    : 'Não há nenhuma sessão em andamento.'}
              </Typography>
            </Stack>
          )}
        </Box>

        {/* Dialog para Criar Nova Sessão */}
        <Dialog open={sessaoCriacao} onClose={() => setSessaoCriacao(false)} fullWidth maxWidth="xs">
          <DialogTitle sx={{ fontWeight: 'bold' }}>Planejar sessão</DialogTitle>
          <DialogContent>
            {erroFormulario && <Alert severity="error" sx={{ mb: 2 }}>{erroFormulario}</Alert>}
            {dataPlanejada && dataPlanejada !== dataAtual && <Alert severity="info" sx={{ mb: 2 }}>
              A data escolhida é diferente de hoje: a sessão ficará planejada e não será aberta agora.
            </Alert>}
            <CamposSessao problemas={problemas} problemaId={problemaId} setProblemaId={setProblemaId}
              data={dataPlanejada} setData={setDataPlanejada} autoavaliacao={fazAutoavaliacao} setAutoavaliacao={setFazAutoavaliacao}
              avaliacaoPares={fazAvaliacaoPar} setAvaliacaoPares={setFazAvaliacaoPar}
              modeloAvaliacao={modeloAvaliacao} setModeloAvaliacao={setModeloAvaliacao} />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setSessaoCriacao(false)} disabled={criarSessaoMutation.isPending}>
              Cancelar
            </Button>
            <Button onClick={handleCriarSessao} variant="contained" disabled={criarSessaoMutation.isPending || acoesDesabilitadas}>
              {criarSessaoMutation.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Dialog de Confirmação de Finalização */}
        <Dialog
          open={confirmarFinalizacao}
          onClose={() => !atualizarSessaoMutation.isPending && setConfirmarFinalizacao(false)}
          fullWidth
          maxWidth="xs"
        >
          <DialogTitle sx={{ fontWeight: 'bold' }}>Finalizar sessão</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Deseja finalizar esta sessão? Ela será salva como concluída e aparecerá na aba Sessões.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmarFinalizacao(false)} disabled={atualizarSessaoMutation.isPending}>
              Cancelar
            </Button>
            <Button
              onClick={handleFinalizarSessao}
              variant="contained"
              disabled={atualizarSessaoMutation.isPending || salvarChamadaMutation.isPending || acoesDesabilitadas}
              sx={{
                backgroundColor: '#D32F2F',
                color: '#FFFFFF',
                '&:hover': { backgroundColor: '#B71C1C' },
              }}
            >
              {atualizarSessaoMutation.isPending ? 'Salvando chamada e finalizando...' : 'Confirmar'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Dialog para abrir sessões anteriores */}
        <Dialog
          open={historicoAberto}
          onClose={() => !reabrindoId && setHistoricoAberto(false)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle sx={{ fontWeight: 'bold' }}>Abrir sessão anterior</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ mb: 2 }}>
              Selecione uma sessão anterior para continuar. Os dados já registrados serão mantidos.
            </DialogContentText>

            {carregandoHistorico ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress sx={{ color: 'var(--tutoria-link, #0066B3)' }} />
              </Box>
            ) : (!historicoPaginado || historicoPaginado.content.length === 0) ? (
              <Alert severity="info">
                Não existem sessões anteriores disponíveis para reabertura.
              </Alert>
            ) : (
              <>
                <List disablePadding>
                  {historicoPaginado.content.map((item, index) => {
                    const estaConcluida = sessaoEstaConcluida(item.status);
                    const estaReabrindo = reabrindoId === item.id;
                    const problema = problemas.find((p) => p.id === item.problemaId);

                    return (
                      <ListItemButton
                        key={item.id}
                        onClick={() => handleReabrirSessao(item.id)}
                        disabled={reabrindoId !== null || acoesDesabilitadas}
                        divider={index !== historicoPaginado.content.length - 1}
                        sx={{ borderRadius: 1.5, py: 1.5 }}
                      >
                        <ListItemText
                          primary={
                            <Typography fontWeight={600}>
                              {problema?.titulo || 'Problema não identificado'}
                            </Typography>
                          }
                          secondary={
                            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 0.5, flexWrap: 'wrap' }}>
                              <Typography variant="caption" color="text.secondary">
                                {normalizarData(item.dataPlanejada).split('-').reverse().join('/')}
                              </Typography>
                              <Chip
                                size="small"
                                label={estaConcluida ? 'Concluída' : 'Planejada'}
                                color={estaConcluida ? 'success' : 'default'}
                                variant="outlined"
                              />
                            </Stack>
                          }
                        />
                        {estaReabrindo && <CircularProgress size={22} sx={{ color: 'var(--tutoria-link, #0066B3)', ml: 2 }} />}
                      </ListItemButton>
                    );
                  })}
                </List>

                {historicoPaginado.totalPages > 1 && (
                  <PaginationComponent
                    paginaAtual={paginaHistorico}
                    totalPaginas={historicoPaginado.totalPages}
                    onChange={setPaginaHistorico}
                  />
                )}
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setHistoricoAberto(false)} disabled={reabrindoId !== null}>
              Fechar
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            severity={snackbar.severity}
            variant="filled"
            onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
            sx={{ borderRadius: 2 }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </div>
    </div>
  );
};
