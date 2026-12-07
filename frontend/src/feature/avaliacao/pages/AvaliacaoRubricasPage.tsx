import { type TouchEvent as ReactTouchEvent, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import './AvaliacaoPage.css';

import { useBuscarConfiguracaoAvaliacao } from '../../../shared/hooks/query/useBuscarConfiguracaoAvaliacao';
import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useBuscarAvaliacaoAluno } from '../../../shared/hooks/query/useBuscarAvaliacaoAluno';
import { useBuscarTagsDaParticipacao } from '../../../shared/hooks/query/useBuscarTagsDaParticipacao';
import { useAvaliarAluno } from '../../../shared/hooks/update/useAvaliarAluno';
import { useSalvarFeedbackIndividual } from '../../../shared/hooks/update/useSalvarFeedbackIndividual';
import {
  avaliacaoService,
  type AvaliacaoAlunoResponse,
} from '../../../shared/services/avaliacaoService';
import { formatarDataPlanejada, formatarHorarioLocal } from '../../../shared/utils/dataHora';

const formatarNota = (valor: number | null | undefined, casas = 2): string => {
  if (valor === null || valor === undefined) return '—';
  return valor.toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
};

const CHAVE_AVALIACAO_PAPEL = '__papel__';

export default function AvaliacaoPage() {
  const navigate = useNavigate();
  const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
  const [searchParams] = useSearchParams();
  const alunoIdFoco = searchParams.get('alunoId');
  const veioDoAluno = searchParams.get('origem') === 'aluno';
  const contextoAluno = searchParams.toString();

  const chaveRascunho = sessaoId ? `@avaliacoes_rascunho_${sessaoId}` : '';

  const [indiceAluno, setIndiceAluno] = useState(0);
  const [direcaoNavegacao, setDirecaoNavegacao] = useState<1 | -1>(1);
  const [animarTrocaAluno, setAnimarTrocaAluno] = useState(false);
  const [avaliacoes, setAvaliacoes] = useState<Record<string, Record<string, number>>>(() => {
    if (!sessaoId) return {};
    try {
      const salvo = localStorage.getItem(`@avaliacoes_rascunho_${sessaoId}`);
      return salvo ? JSON.parse(salvo) : {};
    } catch {
      return {};
    }
  });
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [resultados, setResultados] = useState<Record<string, AvaliacaoAlunoResponse>>({});
  const [mensagem, setMensagem] = useState('');
  const [erroAvaliacao, setErroAvaliacao] = useState('');
  const [carregandoAvaliacoes, setCarregandoAvaliacoes] = useState(true);
  const [erroCarregarAvaliacoes, setErroCarregarAvaliacoes] = useState(false);
  const salvandoRef = useRef(false);
  const toqueInicialRef = useRef<{ x: number; y: number } | null>(null);
  const cabecalhoAlunoRef = useRef<HTMLDivElement>(null);
  const primeiroCriterioRef = useRef<HTMLDivElement>(null);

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
  const { data: turma, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(turmaId || '');
  const acoesDesabilitadas = turma?.ativa !== true;

  const avaliarAlunoMutation = useAvaliarAluno();
  const salvarFeedbackMutation = useSalvarFeedbackIndividual();

  const alunos =
    chamada?.participacoes.map((participacao) => ({
      id: participacao.alunoId,
      participacaoId: participacao.participacaoId ?? '',
      nome: participacao.nome,
      fotoUrl: participacao.fotoPerfilUrl,
      presente: participacao.presente,
      cargo: participacao.papelNome ?? '',
      tags: participacao.observacaoIndividual
        ? participacao.observacaoIndividual
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
        : [],
    })) ?? [];

  const alunosPresentes = alunos.filter((aluno) => aluno.presente);

  // Se vier ?alunoId=... da tela de revisão, já posiciona naquele aluno
  useEffect(() => {
    if (!alunoIdFoco || alunosPresentes.length === 0) return;
    const idx = alunosPresentes.findIndex((a) => a.id === alunoIdFoco);
    if (idx >= 0) {
      setIndiceAluno(idx);
    }
  }, [alunoIdFoco, alunosPresentes.length]);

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

  const alunoAtual = alunosPresentes[indiceAluno];
  const alunoAtualId = alunoAtual?.id;
  const alunoAtualPresente = alunoAtual?.presente ?? false;
  const classeTransicaoAluno = animarTrocaAluno
    ? direcaoNavegacao === 1
      ? 'avaliacao-aluno-transicao avaliacao-aluno-transicao--proximo'
      : 'avaliacao-aluno-transicao avaliacao-aluno-transicao--anterior'
    : '';

  const { data: tagsDaParticipacao = [] } = useBuscarTagsDaParticipacao(
    alunoAtual?.participacaoId || '',
    Boolean(alunoAtual?.participacaoId)
  );

  const tagsAlunoAtual =
    tagsDaParticipacao.length > 0
      ? tagsDaParticipacao.map((tag) => tag.nome)
      : (alunoAtual?.tags ?? []);

  const { data: avaliacaoAlunoSalva } = useBuscarAvaliacaoAluno(
    sessaoId || '',
    alunoAtualId || '',
    Boolean(sessaoId && alunoAtualId && alunoAtualPresente)
  );

  useEffect(() => {
    if (!avaliacaoAlunoSalva || !alunoAtualId) return;

    setResultados((atuais) => ({
      ...atuais,
      [alunoAtualId]: avaliacaoAlunoSalva,
    }));

    setAvaliacoes((atuais) => {
      if (atuais[alunoAtualId]) {
        return atuais;
      }

      return {
        ...atuais,
        [alunoAtualId]: {
          ...Object.fromEntries(
            avaliacaoAlunoSalva.itens.map((item) => [item.criterioModeloId, item.nivelOrdem])
          ),
          ...(avaliacaoAlunoSalva.nivelAvaliacaoPapel != null
            ? { [CHAVE_AVALIACAO_PAPEL]: avaliacaoAlunoSalva.nivelAvaliacaoPapel }
            : {}),
        },
      };
    });
  }, [avaliacaoAlunoSalva, alunoAtualId]);

  // Pré-carrega as avaliações já salvas no backend para TODOS os alunos presentes (ao dar F5)
  const idsPresentesChave = alunosPresentes.map((a) => a.id).join(',');

  useEffect(() => {
    if (!sessaoId || !idsPresentesChave) {
      setCarregandoAvaliacoes(false);
      return;
    }

    let ativo = true;
    const ids = idsPresentesChave.split(',');
    setCarregandoAvaliacoes(true);
    setErroCarregarAvaliacoes(false);

    void Promise.allSettled(
      ids.map((id) => avaliacaoService.obterAvaliacao(sessaoId, id))
    ).then((respostas) => {
      if (!ativo) return;
      setErroCarregarAvaliacoes(respostas.some((resp) => resp.status === 'rejected'));

      const carregados: Record<string, AvaliacaoAlunoResponse> = {};
      const selecoesCarregadas: Record<string, Record<string, number>> = {};

      respostas.forEach((resp, idx) => {
        if (resp.status === 'fulfilled') {
          const id = ids[idx];
          carregados[id] = resp.value;
          selecoesCarregadas[id] = {
            ...Object.fromEntries(
              resp.value.itens.map((item) => [item.criterioModeloId, item.nivelOrdem])
            ),
            ...(resp.value.nivelAvaliacaoPapel != null
              ? { [CHAVE_AVALIACAO_PAPEL]: resp.value.nivelAvaliacaoPapel }
              : {}),
          };
        }
      });

      setResultados((atuais) => ({ ...carregados, ...atuais }));
      setAvaliacoes((atuais) => ({ ...selecoesCarregadas, ...atuais }));
      setCarregandoAvaliacoes(false);
    });

    return () => {
      ativo = false;
    };
  }, [sessaoId, idsPresentesChave]);

  const erroCarregamento = (() => {
    if (!turmaId || !sessaoId) {
      return 'Não foi possível identificar a turma e a sessão para carregar a avaliação.';
    }
    if (chamada && chamada.turmaId !== turmaId) {
      return 'A sessão informada não pertence à turma desta rota.';
    }
    const err = erroConfiguracao || erroChamada || erroSessao;
    if (erroTurma) {
      return erroTurma instanceof Error ? erroTurma.message : 'Não foi possível verificar se a turma está ativa.';
    }
    if (err) {
      return err instanceof Error ? err.message : 'Não foi possível carregar os dados da avaliação.';
    }
    return '';
  })();

  const selecoesAluno = alunoAtual ? avaliacoes[alunoAtual.id] ?? {} : {};
  const criteriosAvaliaveis = criterios;
  const criteriosAvaliados = criteriosAvaliaveis.filter(
    (criterio) => selecoesAluno[criterio.criterioModeloId] !== undefined
  ).length;

  const resultadoAtual = alunoAtual ? resultados[alunoAtual.id] : undefined;
  const rubricasPapelOrdenadas = [...(resultadoAtual?.rubricasPapel ?? [])].sort(
    (a, b) => a.nivelOrdem - b.nivelOrdem
  );
  const rubricaPapelSelecionada = rubricasPapelOrdenadas.find(
    (rubrica) => rubrica.nivelOrdem === selecoesAluno[CHAVE_AVALIACAO_PAPEL]
  );
  const textoRubricaPapelSelecionada = rubricaPapelSelecionada
    ? `${rubricaPapelSelecionada.percentual}% — ${rubricaPapelSelecionada.descricao}`
    : '';
  const papelExigeAvaliacao = (alunoId: string) => {
    const aluno = alunosPresentes.find((item) => item.id === alunoId);
    const resultado = resultados[alunoId];
    return Boolean(aluno?.cargo && resultado?.bonusPapelMaximo && resultado.bonusPapelMaximo > 0);
  };
  const selecaoDivergente = (alunoId: string) => {
    const selecoes = avaliacoes[alunoId];
    if (!selecoes || Object.keys(selecoes).length === 0) return criteriosAvaliaveis.length > 0;
    const itens = resultados[alunoId]?.itens ?? [];
    const papelDivergente = papelExigeAvaliacao(alunoId) &&
      (selecoes[CHAVE_AVALIACAO_PAPEL] === undefined ||
        resultados[alunoId]?.nivelAvaliacaoPapel !== selecoes[CHAVE_AVALIACAO_PAPEL]);
    return papelDivergente || itens.length !== criteriosAvaliaveis.length ||
      criteriosAvaliaveis.some((criterio) =>
        selecoes[criterio.criterioModeloId] === undefined ||
        !itens.some((item) => item.criterioModeloId === criterio.criterioModeloId &&
          item.nivelOrdem === selecoes[criterio.criterioModeloId]));
  };
  const alunosPendentes = alunosPresentes.filter((aluno) => selecaoDivergente(aluno.id));
  const avaliacaoAtualSalva = Boolean(resultadoAtual?.itens.length) &&
    !selecaoDivergente(alunoAtualId || '') && !avaliarAlunoMutation.isPending;
  const totalAvaliacoesSalvas = Object.values(resultados).filter(
    (resultado) => resultado.itens.length > 0
  ).length;

  const dataPlanejada = sessao?.dataPlanejada || chamada?.dataPlanejada;
  const nomeTurma = sessao?.nomeTurma || chamada?.nomeTurma || '';
  const horarioChamada = chamada?.horarioChamadaRealizada ?? null;

  const dataSessao = dataPlanejada ? formatarDataPlanejada(dataPlanejada) : null;
  const horarioChamadaFormatado = formatarHorarioLocal(horarioChamada);

  const salvarSelecoes = async (alunoId: string, selecoes: Record<string, number>) => {
    if (acoesDesabilitadas || !sessaoId || salvandoRef.current || criteriosAvaliaveis.length === 0 ||
        !criteriosAvaliaveis.every((c) => selecoes[c.criterioModeloId] !== undefined) ||
        (papelExigeAvaliacao(alunoId) && selecoes[CHAVE_AVALIACAO_PAPEL] === undefined)) return;
    salvandoRef.current = true;
    try {
      setErroAvaliacao('');
      const resultado = await avaliarAlunoMutation.mutateAsync({
        sessaoId, alunoId,
        dados: { itens: criteriosAvaliaveis.map((criterio) => ({
          criterioModeloId: criterio.criterioModeloId,
          nivelOrdem: selecoes[criterio.criterioModeloId],
        })), nivelAvaliacaoPapel: selecoes[CHAVE_AVALIACAO_PAPEL] ?? null },
      });
      setResultados((atuais) => ({ ...atuais, [alunoId]: resultado }));
      if (chaveRascunho) {
        try {
          const rascunhos = JSON.parse(localStorage.getItem(chaveRascunho) || '{}');
          delete rascunhos[alunoId];
          if (Object.keys(rascunhos).length === 0) localStorage.removeItem(chaveRascunho);
          else localStorage.setItem(chaveRascunho, JSON.stringify(rascunhos));
        } catch {
          // O salvamento no backend já foi confirmado.
        }
      }
    } catch (error) {
      setErroAvaliacao(error instanceof Error ? error.message : 'Não foi possível salvar a avaliação automaticamente.');
    } finally {
      salvandoRef.current = false;
    }
  };

  const alterarSelecao = async (criterioId: string, nivelOrdem: number) => {
    if (acoesDesabilitadas || !alunoAtual || !sessaoId || salvandoRef.current) return;

    const novasSelecoesAluno = {
      ...avaliacoes[alunoAtual.id],
      [criterioId]: nivelOrdem,
    };

    setAvaliacoes((atuais) => {
      const atualizado = {
        ...atuais,
        [alunoAtual.id]: novasSelecoesAluno,
      };
      if (chaveRascunho) {
        localStorage.setItem(chaveRascunho, JSON.stringify(atualizado));
      }
      return atualizado;
    });

    await salvarSelecoes(alunoAtual.id, novasSelecoesAluno);
  };

  const alterarFeedback = (feedback: string) => {
    if (acoesDesabilitadas || !alunoAtual) return;
    setFeedbacks((atuais) => ({ ...atuais, [alunoAtual.id]: feedback }));
  };

  const textoFeedbackAtual = alunoAtual ? feedbacks[alunoAtual.id] ?? '' : '';

  useEffect(() => {
    if (acoesDesabilitadas || !sessaoId || !alunoAtualId || !alunoAtualPresente) return;
    const feedbackOriginal =
      chamada?.participacoes.find((p) => p.alunoId === alunoAtualId)?.feedbackIndividual ?? '';

    if (textoFeedbackAtual.trim() === feedbackOriginal.trim()) return;

    const timer = setTimeout(() => {
      void salvarFeedbackMutation.mutateAsync({
        sessaoId,
        alunoId: alunoAtualId,
        dados: { feedbackIndividual: textoFeedbackAtual.trim() },
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [textoFeedbackAtual, sessaoId, alunoAtualId, alunoAtualPresente, chamada, acoesDesabilitadas]);

  const rolarParaPrimeiroCriterio = () => {
    window.requestAnimationFrame(() => {
      const cabecalho = cabecalhoAlunoRef.current;
      const primeiroCriterio = primeiroCriterioRef.current;
      if (!cabecalho || !primeiroCriterio) return;

      const topoSticky = Number.parseFloat(window.getComputedStyle(cabecalho).top) || 0;
      const alturaCabecalho = cabecalho.getBoundingClientRect().height;
      const topoCriterio = primeiroCriterio.getBoundingClientRect().top;
      const topoAlvo = window.scrollY + topoCriterio - topoSticky - alturaCabecalho - 16;
      window.scrollTo({ top: Math.max(0, topoAlvo), behavior: 'smooth' });
    });
  };

  const selecionarAluno = (indice: number) => {
    if (indice === indiceAluno) return;
    setDirecaoNavegacao(indice > indiceAluno ? 1 : -1);
    setAnimarTrocaAluno(true);
    setIndiceAluno(indice);
    rolarParaPrimeiroCriterio();
  };

  const navegarAluno = (direcao: -1 | 1) => {
    if (alunosPresentes.length < 2) return;
    setDirecaoNavegacao(direcao);
    setAnimarTrocaAluno(true);
    setIndiceAluno((atual) => (atual + direcao + alunosPresentes.length) % alunosPresentes.length);
    rolarParaPrimeiroCriterio();
  };

  const iniciarDeslizeAluno = (event: ReactTouchEvent<HTMLDivElement>) => {
    toqueInicialRef.current = null;
    if (event.touches.length !== 1) return;

    const alvo = event.target;
    if (
      alvo instanceof Element &&
      alvo.closest('button, input, textarea, select, [role="combobox"], [contenteditable="true"]')
    ) return;

    const toque = event.touches[0];
    if (toque) toqueInicialRef.current = { x: toque.clientX, y: toque.clientY };
  };

  const finalizarDeslizeAluno = (event: ReactTouchEvent<HTMLDivElement>) => {
    const inicio = toqueInicialRef.current;
    toqueInicialRef.current = null;
    if (!inicio || event.changedTouches.length !== 1) return;

    const toque = event.changedTouches[0];
    if (!toque) return;
    const deslocamentoX = toque.clientX - inicio.x;
    const deslocamentoY = toque.clientY - inicio.y;
    if (Math.abs(deslocamentoX) < 56 || Math.abs(deslocamentoX) <= Math.abs(deslocamentoY) * 1.2) return;
    navegarAluno(deslocamentoX < 0 ? 1 : -1);
  };

  const carregandoGeral = carregandoTurma || carregandoCriterios || carregandoChamada || carregandoSessao;
  const semDadosDaChamada = alunos.length === 0;
  const semRubricas =
    criteriosAvaliaveis.length === 0 ||
    criteriosAvaliaveis.some((criterio) => criterio.rubricas.length === 0);

  return (
    <Container
      maxWidth="md"
      role="region"
      aria-label={alunoAtual ? `Avaliação de ${alunoAtual.nome}` : 'Avaliação da sessão'}
      onTouchStart={iniciarDeslizeAluno}
      onTouchEnd={finalizarDeslizeAluno}
      onTouchCancel={() => { toqueInicialRef.current = null; }}
      sx={{ py: 3, touchAction: { xs: 'pan-y', sm: 'auto' } }}
    >
      <AppScreenHeader
          title={nomeTurma || 'Avaliação da sessão'}
          onBack={() => {
            if (veioDoAluno && alunoIdFoco) {
              navigate(`/turmas/${turmaId}/turma/alunos/${encodeURIComponent(alunoIdFoco)}`);
              return;
            }
            navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/chamada${contextoAluno ? `?${contextoAluno}` : ''}`);
          }}
          sx={{
            py: 0,
            ml: 0,
            mb: 1.5,
            bgcolor: 'transparent',
            '& .MuiTypography-root': {
              fontSize: { xs: 20, sm: 24 },
              fontWeight: 700,
              lineHeight: 1.2,
            },
          }}
      />

      {turma && !turma.ativa && (
        <Alert severity="info" sx={{ mb: 2 }}>Turma inativa: edição de avaliações desabilitada.</Alert>
      )}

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
              {[
                dataSessao && `Sessão · ${dataSessao}`,
                horarioChamadaFormatado && `Chamada · ${horarioChamadaFormatado}`,
              ]
                .filter(Boolean)
                .join(' · ') || 'Avaliação individual dos alunos'}
            </Typography>
          </Box>
          {alunoAtual && (
            <Chip
              icon={<CheckCircleOutlineRoundedIcon />}
              label={`${totalAvaliacoesSalvas} de ${alunosPresentes.length} avaliações salvas`}
              variant="outlined"
              color={totalAvaliacoesSalvas === alunosPresentes.length ? 'success' : 'warning'}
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
          {erroCarregarAvaliacoes && (
            <Alert severity="error" sx={{ mb: 2 }}>
              Não foi possível conferir todas as avaliações salvas. Recarregue a página antes de continuar.
            </Alert>
          )}
          {alunosPendentes.length > 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Há alterações de rubricas ainda não salvas. Complete e salve a avaliação de cada aluno antes de continuar.
              {alunosPendentes.map((aluno) => (
                <Button key={aluno.id} onClick={() => selecionarAluno(alunosPresentes.findIndex((a) => a.id === aluno.id))}>
                  {aluno.nome}
                </Button>
              ))}
              {alunoAtual && selecaoDivergente(alunoAtual.id) &&
                criteriosAvaliaveis.every((c) => selecoesAluno[c.criterioModeloId] !== undefined) && (
                  <Button disabled={acoesDesabilitadas || avaliarAlunoMutation.isPending}
                    onClick={() => void salvarSelecoes(alunoAtual.id, selecoesAluno)}>
                    Tentar salvar novamente
                  </Button>
                )}
            </Alert>
          )}
          {avaliacaoAtualSalva && resultadoAtual && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Avaliação salva. Nota das rubricas:{' '}
              {formatarNota(resultadoAtual.notaTutorSessao)}
              {resultadoAtual.notaComPapel !== null &&
                ` · Nota com papel: ${formatarNota(resultadoAtual.notaComPapel)}`}
              {resultadoAtual.bonusPapel != null && resultadoAtual.bonusPapel > 0 &&
                ` (+${formatarNota(resultadoAtual.bonusPapel)})`}
            </Alert>
          )}

          {/* BLOCO DO ALUNO FIXADO NO TOPO AO ROLAR */}
          <Box
            ref={cabecalhoAlunoRef}
            sx={{
              position: 'sticky',
              top: { xs: 65, sm: 73 },
              zIndex: 10,
              bgcolor: 'var(--tutoria-fundo, #F8FAFC)',
              pt: 1,
              pb: 1.5,
              mb: 2,
              borderBottom: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Paper
              key={`cabecalho-${alunoAtual.id}`}
              className={classeTransicaoAluno}
              variant="outlined"
              sx={{
                position: 'relative',
                py: { xs: 1.25, sm: 1.75 },
                px: { xs: 1.5, sm: 2 },
                borderRadius: 3,
                mb: 1,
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
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                gap={1.5}
                sx={{ px: { xs: 4, sm: 5 } }}
              >
                <Stack direction="row" alignItems="center" spacing={1.5} minWidth={0}>
                  <Avatar
                    src={alunoAtual.fotoUrl ?? undefined}
                    alt={alunoAtual.nome}
                    sx={{ width: { xs: 40, sm: 48 }, height: { xs: 40, sm: 48 } }}
                  >
                    {alunoAtual.nome.charAt(0)}
                  </Avatar>
                  <Box minWidth={0}>
                    <Typography variant="subtitle1" fontWeight={700} noWrap>
                      {alunoAtual.nome}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" noWrap>
                      {alunoAtual.cargo || 'Sem papel atribuído'}
                      {!alunoAtual.presente && ' · Ausente'}
                    </Typography>
                  </Box>
                </Stack>

                <Box textAlign="right" flexShrink={0}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                    sx={{ fontSize: 10, display: 'block' }}
                  >
                    CRITÉRIOS AVALIADOS
                  </Typography>
                  <Typography
                    variant="subtitle1"
                    color="primary.main"
                    fontWeight={800}
                    lineHeight={1.1}
                  >
                    {criteriosAvaliados}/{criteriosAvaliaveis.length}
                  </Typography>
                </Box>
              </Stack>

              {tagsAlunoAtual.length > 0 && (
                <Stack
                  direction="row"
                  flexWrap="wrap"
                  gap={1}
                  sx={{ mt: 1.5, pl: { xs: 4, sm: 5 } }}
                >
                  {tagsAlunoAtual.map((tag) => (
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

            <Box
              role="progressbar"
              aria-label="Progresso da avaliação por aluno"
              aria-valuemin={1}
              aria-valuemax={alunosPresentes.length}
              aria-valuenow={indiceAluno + 1}
              aria-valuetext={`Aluno ${indiceAluno + 1} de ${alunosPresentes.length}`}
              sx={{ display: { xs: 'block', sm: 'none' }, px: 0.25 }}
            >
              <Stack direction="row" spacing={0.5}>
                {alunosPresentes.map((aluno, indice) => (
                  <Box
                    key={aluno.id}
                    sx={{
                      flex: 1,
                      height: 4,
                      borderRadius: 2,
                      bgcolor: indice === indiceAluno
                        ? 'primary.main'
                        : resultados[aluno.id]?.itens.length
                          ? 'success.main'
                          : 'action.disabledBackground',
                      transition: 'background-color 180ms ease',
                    }}
                  />
                ))}
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.75 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  {indiceAluno + 1} de {alunosPresentes.length}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Deslize para trocar de aluno
                </Typography>
              </Stack>
            </Box>

            <Stack
              direction="row"
              justifyContent="center"
              alignItems="center"
              spacing={1}
              sx={{ display: { xs: 'none', sm: 'flex' } }}
            >
              {alunosPresentes.map((aluno, indice) => {
                const jaSalvo = Boolean(resultados[aluno.id]?.itens.length);
                return (
                  <Button
                    key={aluno.id}
                    aria-label={`Selecionar ${aluno.nome}`}
                    aria-current={indice === indiceAluno ? 'step' : undefined}
                    onClick={() => selecionarAluno(indice)}
                    sx={{
                      minWidth: 10,
                      width: indice === indiceAluno ? 20 : 10,
                      height: 10,
                      p: 0,
                      borderRadius: 5,
                      bgcolor:
                        indice === indiceAluno
                          ? 'primary.main'
                          : jaSalvo
                            ? 'success.light'
                            : 'grey.300',
                      '&:hover': {
                        bgcolor:
                          indice === indiceAluno
                            ? 'primary.dark'
                            : jaSalvo
                              ? 'success.main'
                              : 'grey.400',
                      },
                    }}
                  />
                );
              })}
              <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                {indiceAluno + 1} de {alunosPresentes.length} alunos
              </Typography>
            </Stack>
          </Box>

          {semRubricas ? (
            <Alert severity="info" sx={{ borderRadius: 3, mb: 3 }}>
              <AlertTitle>Rubricas não fornecidas</AlertTitle>
              Os critérios e todos os seus níveis devem vir completos do modelo de avaliação da turma.
              Esta tela não busca nem cria rubricas e não exibirá critérios de exemplo.
            </Alert>
          ) : (
            <Paper
              key={`criterios-${alunoAtual.id}`}
              className={classeTransicaoAluno}
              ref={primeiroCriterioRef}
              variant="outlined"
              sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: 3,
                mb: 2.5,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={2.5}>
                <GroupsRoundedIcon color="primary" />
                <Typography variant="h6" fontWeight={800}>
                  Critérios da rubrica
                </Typography>
              </Stack>

              <Stack spacing={2}>
                {criteriosAvaliaveis.map((criterio) => {
                  const rubricasOrdenadas = [...criterio.rubricas].sort(
                    (a, b) => a.nivelOrdem - b.nivelOrdem
                  );
                  const valorSelecionado = selecoesAluno[criterio.criterioModeloId] ?? '';
                  const rubricaSelecionada = rubricasOrdenadas.find(
                    (r) => r.nivelOrdem === valorSelecionado
                  );
                  const textoCompletoSelecionado = rubricaSelecionada
                    ? `${rubricaSelecionada.percentual}% — ${rubricaSelecionada.descricaoCustomizada}`
                    : '';

                  return (
                    <Box
                      key={criterio.criterioModeloId}
                      sx={{
                        pb: 2,
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        '&:last-child': { pb: 0, borderBottom: 'none' },
                        display: 'grid',
                        gridTemplateColumns: {
                          xs: '1fr',
                          sm: 'minmax(180px, 240px) minmax(0, 1fr)',
                        },
                        gap: { xs: 1, sm: 2 },
                        alignItems: 'center',
                      }}
                    >
                      <Box minWidth={0}>
                        <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.75}>
                          <Typography variant="subtitle2" fontWeight={800} sx={{ fontSize: 15 }}>
                            {criterio.nome}
                          </Typography>
                          <Chip
                            label={`Peso ${criterio.peso}%`}
                            size="small"
                            variant="outlined"
                            sx={{ height: 22, fontSize: 11 }}
                          />
                        </Stack>
                        {criterio.descricao && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            display="block"
                            sx={{ mt: 0.25 }}
                          >
                            {criterio.descricao}
                          </Typography>
                        )}
                      </Box>

                      <Tooltip
                        title={textoCompletoSelecionado.length > 75 ? textoCompletoSelecionado : ''}
                        arrow
                        placement="top"
                      >
                        <Box minWidth={0}>
                          <Select
                            fullWidth
                            size="small"
                            displayEmpty
                            disabled={acoesDesabilitadas || !alunoAtual.presente || avaliarAlunoMutation.isPending}
                            value={valorSelecionado}
                            onChange={(event) =>
                              void alterarSelecao(
                                criterio.criterioModeloId,
                                Number(event.target.value)
                              )
                            }
                            renderValue={() => {
                              if (!rubricaSelecionada) {
                                return (
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    fontWeight={700}
                                  >
                                    -
                                  </Typography>
                                );
                              }
                              return (
                                <Typography
                                  variant="body2"
                                  sx={{
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    whiteSpace: 'normal',
                                    wordBreak: 'break-word',
                                    lineHeight: 1.35,
                                  }}
                                >
                                  <Box component="span" fontWeight={700} color="primary.main">
                                    {rubricaSelecionada.percentual}% —{' '}
                                  </Box>
                                  {rubricaSelecionada.descricaoCustomizada}
                                </Typography>
                              );
                            }}
                            MenuProps={{
                              PaperProps: {
                                sx: {
                                  maxWidth: { xs: 'calc(100vw - 32px)', sm: 520 },
                                  maxHeight: 340,
                                },
                              },
                            }}
                            sx={{
                              borderRadius: 2,
                              bgcolor: 'background.paper',
                              '& .MuiSelect-select': {
                                py: 1,
                                whiteSpace: 'normal',
                              },
                            }}
                          >
                            <MenuItem value="" disabled>
                              <Typography variant="body2" color="text.secondary">
                                -
                              </Typography>
                            </MenuItem>
                            {rubricasOrdenadas.map((rubrica) => (
                              <MenuItem
                                key={rubrica.nivelOrdem}
                                value={rubrica.nivelOrdem}
                                sx={{
                                  whiteSpace: 'normal',
                                  wordBreak: 'break-word',
                                  alignItems: 'flex-start',
                                  py: 1,
                                  borderBottom: '1px solid',
                                  borderColor: 'divider',
                                  '&:last-child': { borderBottom: 'none' },
                                }}
                              >
                                <Typography variant="body2" sx={{ lineHeight: 1.4 }}>
                                  <Box component="span" fontWeight={700} color="primary.main">
                                    {rubrica.percentual}% —{' '}
                                  </Box>
                                  {rubrica.descricaoCustomizada}
                                </Typography>
                              </MenuItem>
                            ))}
                          </Select>
                        </Box>
                      </Tooltip>
                    </Box>
                  );
                })}
              </Stack>
            </Paper>
          )}

          {alunoAtual.cargo && resultadoAtual?.rubricasPapel.length ? (
            <Paper
              variant="outlined"
              sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: 3,
                mb: 2.5,
              }}
            >
              <Stack direction="row" alignItems="center" spacing={1} mb={2.5}>
                <GroupsRoundedIcon color="primary" />
                <Typography variant="h6" fontWeight={800}>
                  Desempenho no papel
                </Typography>
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: '1fr',
                    sm: 'minmax(180px, 240px) minmax(0, 1fr)',
                  },
                  gap: { xs: 1, sm: 2 },
                  alignItems: 'center',
                }}
              >
                <Box minWidth={0}>
                  <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.75}>
                    <Typography variant="subtitle2" fontWeight={800} sx={{ fontSize: 15 }}>
                      {alunoAtual.cargo}
                    </Typography>
                    <Chip
                      label={`Bônus máx. ${formatarNota(resultadoAtual.bonusPapelMaximo)}`}
                      size="small"
                      variant="outlined"
                      sx={{ height: 22, fontSize: 11 }}
                    />
                  </Stack>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    sx={{ mt: 0.25 }}
                  >
                    Selecione o nível de desempenho na função.
                  </Typography>
                </Box>

                <Tooltip
                  title={textoRubricaPapelSelecionada.length > 75 ? textoRubricaPapelSelecionada : ''}
                  arrow
                  placement="top"
                >
                  <Box minWidth={0}>
                    <Select
                      fullWidth
                      size="small"
                      displayEmpty
                      disabled={acoesDesabilitadas || !alunoAtual.presente || avaliarAlunoMutation.isPending}
                      value={selecoesAluno[CHAVE_AVALIACAO_PAPEL] ?? ''}
                      onChange={(event) =>
                        void alterarSelecao(CHAVE_AVALIACAO_PAPEL, Number(event.target.value))
                      }
                      renderValue={() => {
                        if (!rubricaPapelSelecionada) {
                          return (
                            <Typography variant="body2" color="text.secondary" fontWeight={700}>
                              -
                            </Typography>
                          );
                        }
                        return (
                          <Typography
                            variant="body2"
                            sx={{
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              whiteSpace: 'normal',
                              wordBreak: 'break-word',
                              lineHeight: 1.35,
                            }}
                          >
                            <Box component="span" fontWeight={700} color="primary.main">
                              {rubricaPapelSelecionada.percentual}% —{' '}
                            </Box>
                            {rubricaPapelSelecionada.descricao}
                          </Typography>
                        );
                      }}
                      MenuProps={{
                        PaperProps: {
                          sx: {
                            maxWidth: { xs: 'calc(100vw - 32px)', sm: 520 },
                            maxHeight: 340,
                          },
                        },
                      }}
                      sx={{
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        '& .MuiSelect-select': {
                          py: 1,
                          whiteSpace: 'normal',
                        },
                      }}
                    >
                      <MenuItem value="" disabled>
                        <Typography variant="body2" color="text.secondary">
                          -
                        </Typography>
                      </MenuItem>
                      {rubricasPapelOrdenadas.map((rubrica) => (
                        <MenuItem
                          key={rubrica.nivelOrdem}
                          value={rubrica.nivelOrdem}
                          sx={{
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            alignItems: 'flex-start',
                            py: 1,
                            borderBottom: '1px solid',
                            borderColor: 'divider',
                            '&:last-child': { borderBottom: 'none' },
                          }}
                        >
                          <Typography variant="body2" sx={{ lineHeight: 1.4 }}>
                            <Box component="span" fontWeight={700} color="primary.main">
                              {rubrica.percentual}% —{' '}
                            </Box>
                            {rubrica.descricao}
                          </Typography>
                        </MenuItem>
                      ))}
                    </Select>
                  </Box>
                </Tooltip>
              </Box>

              {resultadoAtual.nivelAvaliacaoPapel != null && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
                  Bônus obtido: <strong>+{formatarNota(resultadoAtual.bonusPapel)}</strong>
                </Typography>
              )}
            </Paper>
          ) : null}

          <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 3, mb: 2 }}>
            <Typography variant="subtitle1" fontWeight={800} mb={1}>
              Feedback individual
            </Typography>
            <TextField
              fullWidth
              size="small"
              multiline
              minRows={2}
              maxRows={4}
              value={feedbacks[alunoAtual.id] ?? ''}
              disabled={acoesDesabilitadas}
              onChange={(event) => alterarFeedback(event.target.value)}
              placeholder="Registre um comentário sobre o desempenho deste aluno."
            />
          </Paper>

          {!alunoAtual.presente && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Este aluno está ausente na chamada e não é possível avaliá-lo.
            </Alert>
          )}

          <Button
            fullWidth
            variant="contained"
            size="large"
            disabled={carregandoGeral || carregandoAvaliacoes || erroCarregarAvaliacoes ||
              Boolean(erroCarregamento) || semRubricas || avaliarAlunoMutation.isPending ||
              alunosPendentes.length > 0}
            onClick={() => navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/revisao${contextoAluno ? `?${contextoAluno}` : ''}`)}
            sx={{
              py: 1.4,
              borderRadius: 3,
              fontWeight: 700,
              textTransform: 'none',
              bgcolor: '#D32F2F',
              color: '#FFFFFF',
              '&:hover': { bgcolor: '#B71C1C' },
            }}
          >
            Encerrar avaliação e revisar notas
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
