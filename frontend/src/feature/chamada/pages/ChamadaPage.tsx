import React, { useState, useEffect, useCallback } from 'react';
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
  List, ListItemButton, ListItemText, Chip
} from '@mui/material';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import SaveIcon from '@mui/icons-material/Save';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { AlunoChamadaCard, type AlunoChamada } from '../components/AlunoChamadaCard';
import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { ProblemaDropdown } from '../../sessoes/components/ProblemaDropdown';

import {
  chamadaService,
  type Papel,
  type RegistrarChamadaPayload,
} from '../../../shared/services/chamadaService';
import {
  criarSessao,
  atualizarSessao,
  listarSessoesPorTurma,
  listarHistoricoSessoesPorTurma,
  type Sessao,
} from '../../../shared/services/sessaoService';
import {
  buscarProblemasPorTurma,
  type Problema,
} from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';

import '../../turmas/pages/SalaGeralPage.css';
import { TurmaNavegacao } from '../../turmas/components/TurmaNavegacao';
import { extrairMensagemErro } from '../../../shared/utils/extrairMensagemErro.ts'
import PaginationComponent from '../../../shared/components/PaginationComponent';

// Retorna a data atual no formato YYYY-MM-DD.
const obterDataAtual = (): string => {
  const agora = new Date();

  return [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, '0'),
    String(agora.getDate()).padStart(2, '0'),
  ].join('-');
};

// Normaliza a data para evitar problemas caso venha com horário.
const normalizarData = (data: string): string => {
  return data.slice(0, 10);
};

// Verifica se o status representa uma sessão concluída.
const sessaoEstaConcluida = (status: string): boolean => {
  return status === 'CONCLUIDA' || status === 'FINALIZADA';
};

// Busca todas as páginas de sessões da turma.
const listarTodasSessoesTurma = async (
  turmaId: string
): Promise<Sessao[]> => {
  const primeiraPagina = await listarSessoesPorTurma(turmaId, 0, 100);
  const sessoes = [...primeiraPagina.content];

  for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina++) {
    const resultado = await listarSessoesPorTurma(turmaId, pagina, 100);
    sessoes.push(...resultado.content);
  }

  return sessoes;
};

export const ChamadaPage: React.FC = () => {
  const navigate = useNavigate();
  const { turmaId, sessaoId: paramSessaoId } = useParams<{ sessaoId?: string; turmaId?: string }>();
  const [searchParams] = useSearchParams();

  // Permite obter o sessaoId via rota ou query param
  const [sessaoId, setSessaoId] = useState<string>(
    paramSessaoId || searchParams.get('sessaoId') || ''
  );

  const [alunos, setAlunos] = useState<AlunoChamada[]>([]);
  const [papeis, setPapeis] = useState<Papel[]>([]);
  const [nomeTurma, setNomeTurma] = useState<string>('');
  const [turmaIdSessao, setTurmaIdSessao] = useState<string>(turmaId || '');
  const [dataHoraFormatada, setDataHoraFormatada] = useState<string>('');

  // Estados de Sessão e Configuração da Turma
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [numeroSessao, setNumeroSessao] = useState<number>(0);
  const [planejada, setPlanejada] = useState<Sessao | null>(null);
  const [concluidaHoje, setConcluidaHoje] = useState<Sessao | null>(null);
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [problemaId, setProblemaId] = useState<string>('');
  const [autoavaliacaoTurma, setAutoAvaliacaoTurma] = useState<boolean>(false);
  const [avaliacaoParesTurma, setAvaliacaoParesTurma] = useState<boolean>(false);

  // Estados de Controle de UI/Carregamento
  const [loading, setLoading] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [chamadaRealizada, setChamadaRealizada] = useState<boolean>(false);
  const [criando, setCriando] = useState<boolean>(false);
  const [finalizando, setFinalizando] = useState<boolean>(false);
  const [confirmarFinalizacao, setConfirmarFinalizacao] = useState<boolean>(false);
  const [sessaoCriacao, setSessaoCriacao] = useState<boolean>(false);
  const [fazAutoavaliacao, setFazAutoavaliacao] = useState<boolean>(false);
  const [fazAvaliacaoPar, setFazAvaliacaoPar] = useState<boolean>(false);

  // Estados do histórico de sessões.
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [sessoesAnteriores, setSessoesAnteriores] = useState<Sessao[]>([]);
  const [reabrindoId, setReabrindoId] = useState<string | null>(null);

  const [paginaHistorico, setPaginaHistorico] = useState(0);
  const [totalPaginasHistorico, setTotalPaginasHistorico] = useState(0);

  const tamanhoPaginaHistorico = 10;

  const [, setSessaoContexto] = useState<{
    dataPlanejada: string;
    horarioChamadaRealizada: string | null;
  } | null>(null);

  // Snackbar de Feedback
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info';
  }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const converterCargoParaPapelId = useCallback(
    (cargo: AlunoChamada['cargo']): string | null => {
      if (cargo === 'Coordenador(a)') {
        return papeis.find((p) => p.nome.toLowerCase().includes('coordenador'))?.id || null;
      }
      if (cargo === 'Sec. de Mesa') {
        return papeis.find((p) => p.nome.toLowerCase().includes('mesa'))?.id || null;
      }
      if (cargo === 'Sec. de Quadro') {
        return papeis.find((p) => p.nome.toLowerCase().includes('quadro'))?.id || null;
      }
      return null;
    },
    [papeis]
  );

  const carregarPaginaHistorico = async (pagina: number) => {
    if (!turmaId) return;

    setCarregandoHistorico(true);

    try {
      const resultado = await listarHistoricoSessoesPorTurma(
          turmaId,
          obterDataAtual(),
          pagina,
          tamanhoPaginaHistorico
      );

      setSessoesAnteriores(resultado.content);
      setPaginaHistorico(resultado.number);
      setTotalPaginasHistorico(resultado.totalPages);

    } catch (error) {
      console.error('Erro ao carregar página do histórico:', error);

      setSnackbar({
        open: true,
        message: 'Não foi possível carregar o histórico de sessões.',
        severity: 'error',
      });
    } finally {
      setCarregandoHistorico(false);
    }
  };

  // Carrega a chamada/participações para um determinado sessaoId
  const carregarChamadaDaSessao = useCallback(
    async (idSessao: string, listaPapeis: Papel[]) => {
      try {
        const dadosChamada = await chamadaService.obterChamada(idSessao);

        setChamadaRealizada(Boolean(dadosChamada.horarioChamadaRealizada));

        setTurmaIdSessao(dadosChamada.turmaId || turmaId || '');
        setNomeTurma(dadosChamada.nomeTurma);
        setSessaoContexto({
          dataPlanejada: dadosChamada.dataPlanejada,
          horarioChamadaRealizada: dadosChamada.horarioChamadaRealizada ?? null,
        });

        const dataSessao = new Date(dadosChamada.dataPlanejada);
        const dataFormatada = dataSessao.toLocaleDateString('pt-BR');
        setDataHoraFormatada(
          dadosChamada.horarioChamadaRealizada
            ? `${dataFormatada} · ${new Date(dadosChamada.horarioChamadaRealizada).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
            : `${dataFormatada} · Chamada não registrada`
        );

        const alunosMapeados: AlunoChamada[] = dadosChamada.participacoes.map((item) => {
          const papelEncontrado = listaPapeis.find((p) => p.id === item.papelId);
          let cargo: AlunoChamada['cargo'] = 'Nenhum';
          if (papelEncontrado) {
            const nome = papelEncontrado.nome.toLowerCase();
            if (nome.includes('coordenador')) cargo = 'Coordenador(a)';
            else if (nome.includes('mesa')) cargo = 'Sec. de Mesa';
            else if (nome.includes('quadro')) cargo = 'Sec. de Quadro';
          }

          return {
            id: item.alunoId,
            participacaoId: item.participacaoId ?? null,
            nome: item.nome,
            fotoUrl: item.fotoPerfilUrl || undefined,
            presente: item.presente,
            faltaJustificada: item.faltaJustificada === true,
            cargo,
            tags: item.observacaoIndividual
              ? item.observacaoIndividual.split(',').map((t) => t.trim()).filter(Boolean)
              : [],
          };
        });

        setAlunos(alunosMapeados);
      } catch (error) {
        console.error('Erro ao carregar chamada:', error);
        setSnackbar({
          open: true,
          message: 'Não foi possível carregar os alunos da sessão.',
          severity: 'error',
        });
      }
    },
    [turmaId]
  );

  // Carrega e orquestra as sessões da turma
  const carregarDadosGerais = useCallback(async () => {
    setLoading(true);

    try {
      const listaPapeis = await chamadaService.listarPapeis();
      setPapeis(listaPapeis);

      // Se já existe um ID na rota ou nos parâmetros,
      // carrega diretamente a chamada daquela sessão.
      if (sessaoId) {
        await carregarChamadaDaSessao(sessaoId, listaPapeis);
        return;
      }

      if (!turmaId) return;

      const [turmaData, sessoesTurma, listaProblemas] = await Promise.all([
        turmaService.buscarPorId(turmaId),
        listarTodasSessoesTurma(turmaId),
        buscarProblemasPorTurma(turmaId),
      ]);

      setProblemas(listaProblemas);
      setNomeTurma(turmaData.nome);
      setAutoAvaliacaoTurma(turmaData.autoavaliacao ?? false);
      setAvaliacaoParesTurma(turmaData.avaliacaoPares ?? false);

      const sessaoEmAndamento = sessoesTurma.find(
        (s) => s.status === 'EM_ANDAMENTO'
      );

      if (sessaoEmAndamento) {
        setSessao(sessaoEmAndamento);
        setPlanejada(null);
        setSessaoId(sessaoEmAndamento.id);
        setConcluidaHoje(null);
        setPlanejada(null);

        // Calcula o número da sessão dentro do problema.
        const sessoesDoProblema = sessoesTurma
          .filter((s) => s.problemaId === sessaoEmAndamento.problemaId)
          .sort(
            (a, b) =>
              new Date(a.dataPlanejada).getTime() -
              new Date(b.dataPlanejada).getTime()
          );

        const indice = sessoesDoProblema.findIndex(
          (s) => s.id === sessaoEmAndamento.id
        );

        setNumeroSessao(indice + 1);

        // Recupera a chamada e as participações já registradas.
        await carregarChamadaDaSessao(
          sessaoEmAndamento.id,
          listaPapeis
        );
      } else {
        setSessao(null);
        setNumeroSessao(0);

        const dataAtual = obterDataAtual();

        // Procura uma sessão concluída ou finalizada hoje.
        const sessaoConcluida = sessoesTurma.find(
          (s) =>
            normalizarData(s.dataPlanejada) === dataAtual &&
            sessaoEstaConcluida(s.status)
        );

        // Procura uma sessão planejada para hoje.
        const sessaoParaHoje = sessoesTurma.find(
          (s) =>
            normalizarData(s.dataPlanejada) === dataAtual &&
            s.status === 'PLANEJADA'
        );

        setConcluidaHoje(sessaoConcluida || null);
        setPlanejada(sessaoParaHoje || null);
      }
    } catch (error) {
      console.error('Erro ao carregar contexto da sessão:', error);

      setSnackbar({
        open: true,
        message: 'Não foi possível carregar os dados da sessão.',
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [sessaoId, turmaId, carregarChamadaDaSessao]);

  useEffect(() => {
    carregarDadosGerais();
  }, [carregarDadosGerais]);

  const handleUpdateAluno = (alunoAtualizado: AlunoChamada) => {
    setAlunos((prev) => prev.map((a) => (a.id === alunoAtualizado.id ? alunoAtualizado : a)));
  };

  const abrirHistorico = async () => {
    if (!turmaId) return;

    setHistoricoAberto(true);
    setSessoesAnteriores([]);
    setPaginaHistorico(0);
    setTotalPaginasHistorico(0);

    setCarregandoHistorico(true);

    try {
      // Verifica separadamente se existe uma sessão em andamento.
      const resultado = await listarSessoesPorTurma(
          turmaId,
          0,
          1,
          'EM_ANDAMENTO'
      );

      const sessaoEmAndamento = resultado.content[0];

      if (sessaoEmAndamento) {
        setHistoricoAberto(false);
        setSessao(sessaoEmAndamento);
        setSessaoId(sessaoEmAndamento.id);

        setSnackbar({
          open: true,
          message: 'Já existe uma sessão em andamento nesta turma.',
          severity: 'info',
        });

        return;
      }

      // Carrega a primeira página do histórico.
      const historico = await listarHistoricoSessoesPorTurma(
          turmaId,
          obterDataAtual(),
          0,
          tamanhoPaginaHistorico
      );

      setSessoesAnteriores(historico.content);
      setPaginaHistorico(historico.number);
      setTotalPaginasHistorico(historico.totalPages);

    } catch (error) {
      console.error('Erro ao carregar histórico:', error);

      setHistoricoAberto(false);

      setSnackbar({
        open: true,
        message: 'Não foi possível carregar o histórico de sessões.',
        severity: 'error',
      });
    } finally {
      setCarregandoHistorico(false);
    }
  };

  const handleReabrirSessao = async (sessaoIdSelecionada: string) => {
    if (!turmaId || reabrindoId) return;

    setReabrindoId(sessaoIdSelecionada);

    try {
      // Atualiza a lista antes de reabrir para evitar trabalhar
      // com informações antigas.
      const sessoesTurma = await listarTodasSessoesTurma(turmaId);

      const sessaoEmAndamento = sessoesTurma.find(
        (s) => s.status === 'EM_ANDAMENTO'
      );

      if (sessaoEmAndamento) {
        setHistoricoAberto(false);

        setSessao(sessaoEmAndamento);
        setSessaoId(sessaoEmAndamento.id);

        setSnackbar({
          open: true,
          message: 'Já existe uma sessão em andamento nesta turma.',
          severity: 'error',
        });

        return;
      }

      const sessaoOriginal = sessoesTurma.find(
        (s) => s.id === sessaoIdSelecionada
      );

      if (!sessaoOriginal) {
        throw new Error('A sessão selecionada não foi encontrada.');
      }

      const dataAtual = obterDataAtual();
      const dataSessao = normalizarData(sessaoOriginal.dataPlanejada);

      // Confere novamente se a sessão pode ser reaberta.
      const podeReabrir =
        dataSessao < dataAtual &&
        (
          sessaoOriginal.status === 'PLANEJADA' ||
          sessaoEstaConcluida(sessaoOriginal.status)
        );

      if (!podeReabrir) {
        throw new Error('Esta sessão não está mais disponível para reabertura.');
      }

      // Atualiza a sessão existente, preservando seu ID,
      // problema, data planejada e configurações.
      const sessaoAtualizada = await atualizarSessao({
        sessao: sessaoOriginal.id,
        problema: sessaoOriginal.problemaId,
        dataPlanejada: dataSessao,
        status: 'EM_ANDAMENTO',
        autoavaliacao: sessaoOriginal.autoavaliacao,
        avaliacaoPares: sessaoOriginal.avaliacaoPares,
      });

      setSessao(sessaoAtualizada);
      setPlanejada(null);

      // Calcula novamente o número da sessão no problema.
      const sessoesDoProblema = sessoesTurma
        .filter((s) => s.problemaId === sessaoOriginal.problemaId)
        .sort(
          (a, b) =>
            new Date(a.dataPlanejada).getTime() -
            new Date(b.dataPlanejada).getTime()
        );

      const indice = sessoesDoProblema.findIndex(
        (s) => s.id === sessaoOriginal.id
      );

      setNumeroSessao(indice + 1);

      setHistoricoAberto(false);

      // Ao mudar o ID, o useEffect executará carregarDadosGerais,
      // que chamará carregarChamadaDaSessao para recuperar os dados.
      setSessaoId(sessaoAtualizada.id);

      setSnackbar({
        open: true,
        message: 'Sessão reaberta com sucesso!',
        severity: 'success',
      });
    } catch (error: any) {
      console.error('Erro ao reabrir sessão:', error);

      const mensagemBackend =
        error?.response?.data?.message ||
        error?.message ||
        'Não foi possível reabrir a sessão.';

      setSnackbar({
        open: true,
        message: mensagemBackend,
        severity: 'error',
      });
    } finally {
      setReabrindoId(null);
    }
  };

  // Abrir ou Iniciar Sessão Planejada/Nova
  const onClickCriarOuAbrir = async () => {
    if (!turmaId) return;

    try {
      const dataAtual = obterDataAtual();
      const sessoesTurma = await listarTodasSessoesTurma(turmaId);

      // Não permite iniciar outra sessão enquanto houver uma em andamento.
      const sessaoEmAndamento = sessoesTurma.find(
        (s) => s.status === 'EM_ANDAMENTO'
      );

      if (sessaoEmAndamento) {
        setSessao(sessaoEmAndamento);
        setSessaoId(sessaoEmAndamento.id);

        setSnackbar({
          open: true,
          message: 'Já existe uma sessão em andamento nesta turma.',
          severity: 'info',
        });

        return;
      }

      // Verifica se já existe uma sessão concluída hoje.
      const sessaoConcluida = sessoesTurma.find(
        (s) =>
          normalizarData(s.dataPlanejada) === dataAtual &&
          sessaoEstaConcluida(s.status)
      );

      if (sessaoConcluida) {
        const sessaoReaberta = await atualizarSessao({
          sessao: sessaoConcluida.id,
          problema: sessaoConcluida.problemaId,
          dataPlanejada: normalizarData(sessaoConcluida.dataPlanejada),
          status: 'EM_ANDAMENTO',
          autoavaliacao: sessaoConcluida.autoavaliacao,
          avaliacaoPares: sessaoConcluida.avaliacaoPares,
        });

        setSessao(sessaoReaberta);
        setPlanejada(null);
        setConcluidaHoje(null);
        setSessaoId(sessaoReaberta.id);

        setSnackbar({
          open: true,
          message: 'Sessão de hoje reaberta com sucesso!',
          severity: 'success',
        });

        return;
      }

      // Procura uma sessão planejada para hoje.
      const sessaoExistente = sessoesTurma.find(
        (s) =>
          normalizarData(s.dataPlanejada) === dataAtual &&
          s.status === 'PLANEJADA'
      );

      if (sessaoExistente) {
        const novaSessao = await atualizarSessao({
          sessao: sessaoExistente.id,
          problema: sessaoExistente.problemaId,
          dataPlanejada: normalizarData(sessaoExistente.dataPlanejada),
          status: 'EM_ANDAMENTO',
          autoavaliacao: sessaoExistente.autoavaliacao,
          avaliacaoPares: sessaoExistente.avaliacaoPares,
        });

        setSessao(novaSessao);
        setSessaoId(novaSessao.id);

        return;
      }

      // Inicializa os valores padrão configurados na turma.
      setFazAutoavaliacao(autoavaliacaoTurma);
      setFazAvaliacaoPar(avaliacaoParesTurma);
      setSessaoCriacao(true);
    } catch (error: any) {
      const mensagemBackend =
        error?.response?.data?.message ||
        error?.message ||
        'Erro ao tentar iniciar a sessão.';

      setSnackbar({
        open: true,
        message: mensagemBackend,
        severity: 'error',
      });
    }
  };

  const handleCriarSessao = async () => {
    if (!problemaId) {
      setSnackbar({
        open: true,
        message: 'Por favor, selecione um problema.',
        severity: 'error',
      });

      return;
    }

    try {
      setCriando(true);

      const dataAtual = obterDataAtual();

      // Verifica se a data atual está dentro do período do problema.
      const problemaSelecionado = problemas.find(
        (p) => p.id === problemaId
      );

      if (problemaSelecionado) {
        const dataInicio = normalizarData(problemaSelecionado.dataInicio);
        const dataFim = normalizarData(problemaSelecionado.dataFim);

        if (dataAtual < dataInicio || dataAtual > dataFim) {
          const dataInicioFmt = dataInicio.split('-').reverse().join('/');
          const dataFimFmt = dataFim.split('-').reverse().join('/');

          setSnackbar({
            open: true,
            message: `Não é possível abrir uma sessão fora do período do problema selecionado (entre ${dataInicioFmt} e ${dataFimFmt}).`,
            severity: 'error',
          });

          return;
        }
      }

      const novaSessao = await criarSessao({
        problema: problemaId,
        dataPlanejada: dataAtual,
        status: 'EM_ANDAMENTO',
        autoavaliacao: fazAutoavaliacao,
        avaliacaoPares: fazAvaliacaoPar,
      });

      setSessao(novaSessao);
      setSessaoCriacao(false);
      setProblemaId('');
      setSessaoId(novaSessao.id);
    } catch (error: any) {
      const mensagemBackend =
        error?.response?.data?.message ||
        error?.message ||
        'Ocorreu um erro ao criar a sessão.';

      setSnackbar({
        open: true,
        message: mensagemBackend,
        severity: 'error',
      });
    } finally {
      setCriando(false);
    }
  };

  // Salva a chamada no backend
  const handleSalvarChamada = async (): Promise<boolean> => {
    if (!sessaoId) {
      setSnackbar({
        open: true,
        message: 'Nenhuma sessão informada ou em andamento.',
        severity: 'info',
      });
      return false;
    }

    setSalvando(true);
    try {
      const payload: RegistrarChamadaPayload = {
        sessaoId,
        participacoes: alunos.map((aluno) => ({
          alunoId: aluno.id,
          presente: aluno.presente,
          faltaJustificada: !aluno.presente && aluno.faltaJustificada,
          papelId: converterCargoParaPapelId(aluno.cargo),
          observacaoIndividual: aluno.tags.length > 0 ? aluno.tags.join(', ') : null,
        })),
      };

      await chamadaService.salvarChamada(payload);
      setChamadaRealizada(true);
      await carregarChamadaDaSessao(sessaoId, papeis);

      setSnackbar({
        open: true,
        message: chamadaRealizada
          ? 'Chamada atualizada com sucesso!'
          : 'Chamada registrada com sucesso!',
        severity: 'success',
      });
      return true;
    } catch (error: any) {
      console.error('Erro ao salvar chamada:', error);
      setSnackbar({
        open: true,
        message: extrairMensagemErro(error,
          'Erro ao salvar chamada no servidor.'),
        severity: 'error',
      });
      return false;
    } finally {
      setSalvando(false);
    }
  };

  const handleFinalizarSessao = async () => {
    if (!sessao || !turmaId) {
      setSnackbar({
        open: true,
        message: 'Não foi possível identificar a sessão ou a turma.',
        severity: 'error',
      });
      return;
    }

    setFinalizando(true);

    try {
      // 1. Salva automaticamente a chamada com os dados atuais.
      const chamadaSalva = await handleSalvarChamada();

      // Se não conseguir salvar, interrompe a finalização.
      if (!chamadaSalva) {
        return;
      }

      // 2. Somente após salvar a chamada, conclui a sessão.
      await atualizarSessao({
        sessao: sessao.id,
        problema: sessao.problemaId,
        dataPlanejada: sessao.dataPlanejada,
        status: 'CONCLUIDA',
        autoavaliacao: sessao.autoavaliacao,
        avaliacaoPares: sessao.avaliacaoPares,
      });

      // 3. Fecha o diálogo e retorna à página de sessões.
      setConfirmarFinalizacao(false);

      setSnackbar({
        open: true,
        message: 'Chamada salva e sessão finalizada com sucesso!',
        severity: 'success',
      });

      navigate(`/turmas/${turmaId}/sessoes`);

    } catch (error: any) {
      console.error('Erro ao finalizar sessão:', error);

      setSnackbar({
        open: true,
        message:
          error?.response?.data?.message ||
          error?.message ||
          'Não foi possível finalizar a sessão.',
        severity: 'error',
      });

    } finally {
      setFinalizando(false);
    }
  };

  // Navega para avaliação salvando a chamada previamente
  const handleIniciarAvaliacao = async () => {
    if (!sessaoId) {
      setSnackbar({
        open: true,
        message: 'Inicie a avaliação a partir de uma sessão ativa.',
        severity: 'info',
      });
      return;
    }

    const salvou = await handleSalvarChamada();
    if (salvou) {
      const idTurma = turmaIdSessao || turmaId;
      if (idTurma) {
        navigate(`/turmas/${idTurma}/sessoes/${sessaoId}/avaliacao`);
      } else {
        setSnackbar({
          open: true,
          message: 'Não foi possível identificar a turma para abrir a avaliação.',
          severity: 'error',
        });
      }
    }
  };

  return (
    <div className="sala">
      <div className="sala__conteudo">
        <TurmaNavegacao turmaId={turmaId} nomeTurma={nomeTurma} />

        {/* Seção Principal da Sessão Atual */}
        <Box sx={{ mt: 3 }}>
          {loading ? (
            <Box display="flex" justifyContent="center" py={6}>
              <CircularProgress sx={{ color: '#0066B3' }} />
            </Box>
          ) : sessaoId || sessao ? (
            <>
              {/* Header com Ações da Sessão Ativa */}
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: theme => theme.palette.secondary.main }}>
                    {numeroSessao > 0 ? `Sessão ${numeroSessao}` : 'Sessão de Tutoria'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {dataHoraFormatada}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Button
                    variant="outlined"
                    startIcon={salvando ? <CircularProgress size={18} /> : <SaveIcon />}
                    onClick={handleSalvarChamada}
                    disabled={salvando || loading}
                    sx={{
                      borderColor: '#0066B3',
                      color: '#0066B3',
                      textTransform: 'none',
                      fontWeight: 700,
                      borderRadius: 2.5,
                      px: 2.5,
                      py: 1.2,
                      '&:hover': {
                        borderColor: '#004C87',
                        backgroundColor: '#F0F7FF',
                      },
                    }}
                  >
                    {salvando
                      ? chamadaRealizada
                        ? 'Atualizando...'
                        : 'Salvando...'
                      : chamadaRealizada
                        ? 'Atualizar chamada'
                        : 'Salvar chamada'}

                  </Button>

                  <Button
                    variant="contained"
                    startIcon={<AssignmentTurnedInIcon />}
                    onClick={handleIniciarAvaliacao}
                    disabled={salvando || loading}
                    sx={{
                      backgroundColor: '#FF5722',
                      textTransform: 'none',
                      fontWeight: 700,
                      borderRadius: 2.5,
                      px: 2.5,
                      py: 1.2,
                      boxShadow: 'none',
                      '&:hover': {
                        backgroundColor: '#E64A19',
                        boxShadow: 'none',
                      },
                    }}
                  >
                    Avaliações
                  </Button>
                </Stack>
              </Box>

              {/* Lista de Alunos na Chamada */}
              {alunos.length > 0 ? (
                alunos.map((aluno) => (
                  <AlunoChamadaCard
                    key={aluno.id}
                    aluno={aluno}
                    cargosIndisponiveis={alunos
                      .filter((outroAluno) => outroAluno.id !== aluno.id)
                      .map((outroAluno) => outroAluno.cargo)}
                    onUpdateAluno={handleUpdateAluno}
                  />
                ))
              ) : (
                <Alert severity="info">
                  Nenhum aluno encontrado para a chamada desta sessão.
                </Alert>
              )}

              {sessao?.status === 'EM_ANDAMENTO' && (
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => setConfirmarFinalizacao(true)}
                  disabled={salvando || finalizando}
                  sx={{
                    mt: 3,
                    backgroundColor: '#D32F2F',
                    textTransform: 'none',
                    fontWeight: 700,
                    borderRadius: 2.5,
                    py: 1.2,
                    '&:hover': { backgroundColor: '#B71C1C' },
                  }}
                >
                  Finalizar sessão
                </Button>
              )}
            </>
          ) : (
            /* Estado Sem Sessão Em Andamento */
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
                sx={{
                  borderRadius: '15px',
                  height: '42px',
                  textTransform: 'none',
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 500,
                  fontSize: '14px',
                }}
              >
                {concluidaHoje
                  ? 'Reabrir sessão de hoje'
                  : planejada
                    ? 'Abrir sessão planejada'
                    : 'Criar Sessão Agora'}
              </Button>

              <Button
                fullWidth
                variant="outlined"
                color="primary"
                onClick={abrirHistorico}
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
                  color: '#7c8a9c',
                  fontFamily: "'Poppins', sans-serif",
                }}
              >
                {concluidaHoje
                  ? 'A sessão de hoje já foi concluída. Deseja reabri-la?'
                  : planejada
                    ? 'Há uma sessão planejada para hoje!'
                    : 'Não há nenhuma sessão em andamento.'}
              </Typography>
            </Stack>
          )}
        </Box>

        {/* Dialog para Criar Nova Sessão */}
        <Dialog open={sessaoCriacao} onClose={() => setSessaoCriacao(false)} fullWidth maxWidth="xs">
          <DialogTitle sx={{ fontWeight: 'bold' }}>Abrir nova sessão</DialogTitle>
          <DialogContent>
            <Stack sx={{ mb: 2, mt: 1 }}>
              <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary', mb: 0.5 }}>
                Problema:
              </Typography>
              <ProblemaDropdown problemas={problemas} value={problemaId} onChange={setProblemaId} />
            </Stack>

            <Stack sx={{ mb: 2 }}>
              <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary' }}>
                Habilitar Autoavaliação:
              </Typography>
              <SwitchComponent checked={fazAutoavaliacao} onChange={(e) => setFazAutoavaliacao(e.target.checked)} />
            </Stack>

            <Stack sx={{ mb: 2 }}>
              <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary' }}>
                Habilitar Avaliação em Pares:
              </Typography>
              <SwitchComponent checked={fazAvaliacaoPar} onChange={(e) => setFazAvaliacaoPar(e.target.checked)} />
            </Stack>

            <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 3, gap: 1 }}>
              <Button onClick={() => setSessaoCriacao(false)} disabled={criando}>
                Cancelar
              </Button>
              <Button onClick={handleCriarSessao} variant="contained" disabled={criando}>
                {criando ? 'Salvando...' : 'Abrir sessão'}
              </Button>
            </Stack>
          </DialogContent>
        </Dialog>

        <Dialog
          open={confirmarFinalizacao}
          onClose={() => !finalizando && setConfirmarFinalizacao(false)}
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
            <Button onClick={() => setConfirmarFinalizacao(false)} disabled={finalizando}>
              Cancelar
            </Button>
            <Button
              onClick={handleFinalizarSessao}
              variant="contained"
              disabled={finalizando || salvando}
              sx={{
                backgroundColor: '#D32F2F',
                '&:hover': { backgroundColor: '#B71C1C' },
              }}
            >
              {finalizando ? 'Salvando chamada e finalizando...' : 'Confirmar'}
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
          <DialogTitle sx={{ fontWeight: 'bold' }}>
            Abrir sessão anterior
          </DialogTitle>

          <DialogContent>
            <DialogContentText sx={{ mb: 2 }}>
              Selecione uma sessão anterior para continuar. Os dados já registrados
              serão mantidos.
            </DialogContentText>

            {carregandoHistorico ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress sx={{ color: '#0066B3' }} />
              </Box>
            ) : sessoesAnteriores.length === 0 ? (
              <Alert severity="info">
                Não existem sessões anteriores disponíveis para reabertura.
              </Alert>
            ) : (
                <>
              <List disablePadding>
                {sessoesAnteriores.map((item, index) => {
                  const estaConcluida = sessaoEstaConcluida(item.status);
                  const estaReabrindo = reabrindoId === item.id;

                  const problema = problemas.find(
                    (p) => p.id === item.problemaId
                  );

                  return (
                    <ListItemButton
                      key={item.id}
                      onClick={() => handleReabrirSessao(item.id)}
                      disabled={reabrindoId !== null}
                      divider={index !== sessoesAnteriores.length - 1}
                      sx={{
                        borderRadius: 1.5,
                        py: 1.5,
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography fontWeight={600}>
                            {problema?.titulo || 'Problema não identificado'}
                          </Typography>
                        }
                        secondary={
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            sx={{ mt: 0.5, flexWrap: 'wrap' }}
                          >
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {normalizarData(item.dataPlanejada)
                                .split('-')
                                .reverse()
                                .join('/')}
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

                      {estaReabrindo && (
                        <CircularProgress
                          size={22}
                          sx={{ color: '#0066B3', ml: 2 }}
                        />
                      )}
                    </ListItemButton>
                  );
                })}
              </List>

            {totalPaginasHistorico > 1 && (
              <PaginationComponent
              paginaAtual={paginaHistorico}
            totalPaginas={totalPaginasHistorico}
            onChange={carregarPaginaHistorico}
            />
            )}
        </>
      )}
          </DialogContent>

          <DialogActions>
            <Button
              onClick={() => setHistoricoAberto(false)}
              disabled={reabrindoId !== null}
            >
              Fechar
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar de Notificações */}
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