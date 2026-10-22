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
} from '../services/chamadaService';
import {
  criarSessao,
  listarSessoesPorProblema,
  atualizarSessao,
  listarSessoesPorTurma,
  type Sessao,
} from '../../sessoes/services/sessaoService';
import {
  buscarProblemasPorTurma,
  type Problema,
} from '../../problemas/services/problemasService';
import { turmaService } from '../../turmas/services/turmaService';

import { NavLink } from 'react-router-dom';
import '../../turmas/pages/SalaGeralPage.css';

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
  const [problemas, setProblemas] = useState<Problema[]>([]);
  const [problemaId, setProblemaId] = useState<string>('');
  const [autoavaliacaoTurma, setAutoAvaliacaoTurma] = useState<boolean>(false);
  const [avaliacaoParesTurma, setAvaliacaoParesTurma] = useState<boolean>(false);

  // Estados de Controle de UI/Carregamento
  const [loading, setLoading] = useState<boolean>(true);
  const [salvando, setSalvando] = useState<boolean>(false);
  const [criando, setCriando] = useState<boolean>(false);
  const [finalizando, setFinalizando] = useState<boolean>(false);
  const [confirmarFinalizacao, setConfirmarFinalizacao] = useState<boolean>(false);
  const [sessaoCriacao, setSessaoCriacao] = useState<boolean>(false);
  const [fazAutoavaliacao, setFazAutoavaliacao] = useState<boolean>(false);
  const [fazAvaliacaoPar, setFazAvaliacaoPar] = useState<boolean>(false);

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

  // Carrega a chamada/participações para um determinado sessaoId
  const carregarChamadaDaSessao = useCallback(
    async (idSessao: string, listaPapeis: Papel[]) => {
      try {
        const dadosChamada = await chamadaService.obterChamada(idSessao);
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

      if (sessaoId) {
        await carregarChamadaDaSessao(sessaoId, listaPapeis);
      } else if (turmaId) {
        const listaProblemas = await buscarProblemasPorTurma(turmaId);
        setProblemas(listaProblemas);

        const [resultados, turmaData, sessoesTurma] = await Promise.all([
          Promise.all(
            listaProblemas.map(async (prob) => {
              const pagina = await listarSessoesPorProblema(prob.id);
              return { problema: prob, sessoes: pagina.content };
            })
          ),
          turmaService.buscarPorId(turmaId),
          listarSessoesPorTurma(turmaId),
        ]);

        setNomeTurma(turmaData.nome);
        setAutoAvaliacaoTurma(turmaData.autoavaliacao ?? false);
        setAvaliacaoParesTurma(turmaData.avaliacaoPares ?? false);

        const atual = resultados
          .flatMap(({ problema, sessoes }) =>
            sessoes
              .filter((s) => s.status === 'EM_ANDAMENTO')
              .map((s) => ({ sessao: s, problema }))
          )[0];

        if (atual) {
          setSessao(atual.sessao);
          setSessaoId(atual.sessao.id);
          const sessoesDoProblema = resultados.find((r) => r.problema.id === atual.sessao.problemaId)?.sessoes ?? [];
          const ordenadas = [...sessoesDoProblema].sort(
            (a, b) => new Date(a.dataPlanejada).getTime() - new Date(b.dataPlanejada).getTime()
          );
          setNumeroSessao(ordenadas.findIndex((s) => s.id === atual.sessao.id) + 1);

          await carregarChamadaDaSessao(atual.sessao.id, listaPapeis);
        } else {
          setSessao(null);
          setNumeroSessao(0);

          const agora = new Date();
          const dataAtual = [
            agora.getFullYear(),
            String(agora.getMonth() + 1).padStart(2, '0'),
            String(agora.getDate()).padStart(2, '0'),
          ].join('-');

          const sessaoParaHoje = sessoesTurma.content.find(
            (s) => s.dataPlanejada === dataAtual && s.status === 'PLANEJADA'
          );

          setPlanejada(sessaoParaHoje || null);
        }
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

  // Abrir ou Iniciar Sessão Planejada/Nova
  const onClickCriarOuAbrir = async () => {
    if (!turmaId) return;

    try {
      const agora = new Date();
      const dataAtual = [
        agora.getFullYear(),
        String(agora.getMonth() + 1).padStart(2, '0'),
        String(agora.getDate()).padStart(2, '0'),
      ].join('-');

      const pagina = await listarSessoesPorTurma(turmaId);
      const sessoesTurma = pagina.content;

      // Validação: verifica se já existe uma sessão CONCLUÍDA ou FINALIZADA hoje
      const sessaoConcluidaHoje = sessoesTurma.find(
        (s) => s.dataPlanejada === dataAtual && (s.status === 'CONCLUIDA' || s.status === 'FINALIZADA')
      );

      if (sessaoConcluidaHoje) {
        setSnackbar({
          open: true,
          message: 'Já existe uma sessão concluída hoje. Não é possível criar uma nova sessão no mesmo dia.',
          severity: 'error',
        });
        return;
      }

      const sessaoExistente = sessoesTurma.find(
        (s) => s.dataPlanejada === dataAtual && s.status === 'PLANEJADA'
      );

      if (sessaoExistente) {
        const novaSessao = await atualizarSessao({
          sessao: sessaoExistente.id,
          problema: sessaoExistente.problemaId,
          dataPlanejada: dataAtual,
          status: 'EM_ANDAMENTO',
          autoavaliacao: sessaoExistente.autoavaliacao,
          avaliacaoPares: sessaoExistente.avaliacaoPares,
        });

        setSessao(novaSessao);
        setSessaoId(novaSessao.id);
        await carregarDadosGerais();
      } else {
        // Inicializa com os valores padrão configurados na turma
        setFazAutoavaliacao(autoavaliacaoTurma);
        setFazAvaliacaoPar(avaliacaoParesTurma);
        setSessaoCriacao(true);
      }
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
      setSnackbar({ open: true, message: 'Por favor, selecione um problema.', severity: 'error' });
      return;
    }

    try {
      setCriando(true);
      const agora = new Date();
      const dataAtual = [
        agora.getFullYear(),
        String(agora.getMonth() + 1).padStart(2, '0'),
        String(agora.getDate()).padStart(2, '0'),
      ].join('-');

      // Validação: garante que a data atual está dentro do período do problema selecionado
      const problemaSelecionado = problemas.find((p) => p.id === problemaId);
      if (problemaSelecionado) {
        if (dataAtual < problemaSelecionado.dataInicio || dataAtual > problemaSelecionado.dataFim) {
          const dataInicioFmt = problemaSelecionado.dataInicio.split('-').reverse().join('/');
          const dataFimFmt = problemaSelecionado.dataFim.split('-').reverse().join('/');
          setSnackbar({
            open: true,
            message: `Não é possível abrir uma sessão fora do período do problema selecionado (entre ${dataInicioFmt} e ${dataFimFmt}).`,
            severity: 'error',
          });
          setCriando(false);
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
      setSessaoId(novaSessao.id);
      setSessaoCriacao(false);
      setProblemaId('');

      await carregarDadosGerais();
    } catch (error: any) {
      const mensagemBackend =
        error?.response?.data?.message ||
        error?.message ||
        'Ocorreu um erro ao criar a sessão.';

      setSnackbar({ open: true, message: mensagemBackend, severity: 'error' });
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
      await carregarChamadaDaSessao(sessaoId, papeis);

      setSnackbar({
        open: true,
        message: 'Chamada registrada com sucesso!',
        severity: 'success',
      });
      return true;
    } catch (error: any) {
      console.error('Erro ao salvar chamada:', error);
      setSnackbar({
        open: true,
        message: 'Erro ao salvar chamada no servidor.',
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
      await atualizarSessao({
        sessao: sessao.id,
        problema: sessao.problemaId,
        dataPlanejada: sessao.dataPlanejada,
        status: 'CONCLUIDA',
        autoavaliacao: sessao.autoavaliacao,
        avaliacaoPares: sessao.avaliacaoPares,
      });
      setConfirmarFinalizacao(false);
      navigate(`/turmas/${turmaId}/sessoes`);
    } catch (error) {
      setSnackbar({
        open: true,
        message: error instanceof Error ? error.message : 'Não foi possível finalizar a sessão.',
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

  const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
    { rotulo: 'Turma', caminho: '/turma' },
  ];

  const base = `/turmas/${turmaId}`;

  return (
    <div className="sala">
      <div className="sala__conteudo">
        {/* Cabeçalho da Sala */}
        <div className="titulo-linha">
          <h1 className="titulo-linha__nome">{nomeTurma || "Carregando..."}</h1>
          <nav className="abas" aria-label="Seções da turma">
            {ABAS.map((aba) => (
              <NavLink
                key={aba.rotulo}
                to={`${base}${aba.caminho}`}
                end
                className={aba.caminho === '/sessao-atual' ? 'aba aba--ativa' : 'aba'}
              >
                {aba.rotulo}
              </NavLink>
            ))}
          </nav>
        </div>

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
                    {salvando ? 'Salvando...' : 'Salvar chamada'}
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
                    Iniciar avaliação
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
            <Stack sx={{ width: '100%', alignItems: 'center', mt: 4 }}>
              <Typography
                sx={{
                  margin: '32px 0 24px',
                  textAlign: 'center',
                  color: '#7c8a9c',
                  fontFamily: "'Poppins', sans-serif",
                }}
              >
                {planejada ? 'Há uma sessão planejada para hoje!' : 'Não há nenhuma sessão em andamento.'}
              </Typography>

              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={onClickCriarOuAbrir}
                sx={{
                  maxWidth: '360px',
                  backgroundColor: '#0066B3',
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 600,
                  borderRadius: 2,
                  py: 1.2,
                  px: 3,
                }}
              >
                {planejada ? 'Abrir sessão planejada' : 'Criar nova sessão'}
              </Button>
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
              disabled={finalizando}
              sx={{ backgroundColor: '#D32F2F', '&:hover': { backgroundColor: '#B71C1C' } }}
            >
              {finalizando ? 'Finalizando...' : 'Confirmar'}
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