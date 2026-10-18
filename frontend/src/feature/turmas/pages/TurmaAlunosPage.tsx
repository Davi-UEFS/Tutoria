import { useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Menu,
  MenuItem,
  Chip,
  Divider,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { inscricaoService, type AlunoTurmaResponse } from '../../alunos/services/inscricaoService';
import { turmaService, type TurmaResponseDTO } from '../services/turmaService';
import { listarSessoesPorTurma, type Sessao } from '../../sessoes/services/sessaoService';
import { chamadaService, type ChamadaResponse, type ItemChamadaResponse } from '../../chamada/services/chamadaService';
import { avaliacaoService, type AvaliacaoAlunoResponse } from '../../avaliacao/services/avaliacaoService';
import { buscarProblemasPorTurma } from '../../problemas/services/problemasService';
import type { Problema } from '../../problemas/services/problemasService';
import type { CriterioConfigurado } from '../services/turmaService';
import './SalaGeralPage.css';

const ABAS = [
  { rotulo: 'Geral', caminho: '' },
  { rotulo: 'Problemas', caminho: '/problemas' },
  { rotulo: 'Sessões', caminho: '/sessoes' },
  { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
  { rotulo: 'Turma', caminho: '/turma' },
];

const TAMANHO_PAGINA = 100;
const TAMANHO_PAGINA_SESSOES = 100;

interface ResumoAluno {
  presencas: number;
  sessoesConsideradas: number;
  papeis: Record<string, number>;
}

interface DesempenhoSessaoAluno {
  sessao: Sessao;
  problemaNome: string;
  participacao: ItemChamadaResponse;
  avaliacao: AvaliacaoAlunoResponse | null;
}

async function listarTodosAlunos(turmaId: string): Promise<AlunoTurmaResponse[]> {
  const primeiraPagina = await inscricaoService.listarAlunosDaTurma(turmaId, 0, TAMANHO_PAGINA);
  const alunos = [...primeiraPagina.content];

  for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina += 1) {
    const resultado = await inscricaoService.listarAlunosDaTurma(turmaId, pagina, TAMANHO_PAGINA);
    alunos.push(...resultado.content);
  }

  return alunos;
}

async function listarTodasSessoes(turmaId: string): Promise<Sessao[]> {
  const primeiraPagina = await listarSessoesPorTurma(turmaId, 0, TAMANHO_PAGINA_SESSOES);
  const sessoes = [...primeiraPagina.content];

  for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina += 1) {
    const resultado = await listarSessoesPorTurma(turmaId, pagina, TAMANHO_PAGINA_SESSOES);
    sessoes.push(...resultado.content);
  }

  return sessoes;
}

function formatarNota(nota: number | null | undefined): string {
  return nota == null
    ? '—'
    : nota.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function TurmaAlunosPage() {
  const { turmaId, alunoId } = useParams<{ turmaId: string; alunoId?: string }>();
  const navigate = useNavigate();
  const [turma, setTurma] = useState<TurmaResponseDTO | null>(null);
  const [alunos, setAlunos] = useState<AlunoTurmaResponse[]>([]);
  const [sessoesConcluidas, setSessoesConcluidas] = useState<Sessao[]>([]);
  const [chamadasPorSessao, setChamadasPorSessao] = useState<Record<string, ChamadaResponse>>({});
  const [problemasPorId, setProblemasPorId] = useState<Record<string, Problema>>({});
  const [resumosAlunos, setResumosAlunos] = useState<Record<string, ResumoAluno>>({});
  const [erroResumo, setErroResumo] = useState('');
  const [carregandoResumo, setCarregandoResumo] = useState(true);
  const [desempenhoAluno, setDesempenhoAluno] = useState<DesempenhoSessaoAluno[]>([]);
  const [criterios, setCriterios] = useState<CriterioConfigurado[]>([]);
  const [carregandoDesempenho, setCarregandoDesempenho] = useState(false);
  const [erroDesempenho, setErroDesempenho] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [alunoParaRemover, setAlunoParaRemover] = useState<AlunoTurmaResponse | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [alunoMenu, setAlunoMenu] = useState<AlunoTurmaResponse | null>(null);
  const [aviso, setAviso] = useState<{
    mensagem: string;
    severidade: 'success' | 'info' | 'error';
  } | null>(null);

  useEffect(() => {
    if (!turmaId) {
      setErro('Não foi possível identificar a turma.');
      setCarregando(false);
      setCarregandoResumo(false);
      return;
    }

    let ativo = true;
    setCarregando(true);
    setCarregandoResumo(true);
    setErro('');
    setErroResumo('');
    setResumosAlunos({});
    setChamadasPorSessao({});
    setSessoesConcluidas([]);

    Promise.all([
      turmaService.buscarPorId(turmaId),
      listarTodosAlunos(turmaId),
    ])
      .then(([dadosTurma, listaAlunos]) => {
        if (!ativo) return;
        setTurma(dadosTurma);
        setAlunos(listaAlunos);

        void (async () => {
          try {
            const [sessoes, problemas] = await Promise.all([
              listarTodasSessoes(turmaId),
              buscarProblemasPorTurma(turmaId),
            ]);
            if (!ativo) return;

            const concluidas = sessoes.filter((sessao) => sessao.status === 'CONCLUIDA');
            setSessoesConcluidas(concluidas);
            setProblemasPorId(Object.fromEntries(problemas.map((problema) => [problema.id, problema])));

            const chamadas: Array<{ sessaoId: string; chamada: ChamadaResponse }> = [];
            for (let inicio = 0; inicio < concluidas.length; inicio += 8) {
              const lote = concluidas.slice(inicio, inicio + 8);
              chamadas.push(...await Promise.all(
                lote.map(async (sessao) => ({
                  sessaoId: sessao.id,
                  chamada: await chamadaService.obterChamada(sessao.id),
                }))
              ));
              if (!ativo) return;
            }

            const chamadasMap = Object.fromEntries(
              chamadas.map(({ sessaoId, chamada }) => [sessaoId, chamada])
            );
            const resumos = Object.fromEntries(
              listaAlunos.map((aluno) => {
                const participacoes = chamadas
                  .map(({ chamada }) => chamada.participacoes.find((item) => item.alunoId === aluno.id))
                  .filter((item): item is ItemChamadaResponse => item !== undefined);
                const papeis = participacoes.reduce<Record<string, number>>((contagens, participacao) => {
                  if (participacao.presente && participacao.papelNome) {
                    contagens[participacao.papelNome] = (contagens[participacao.papelNome] ?? 0) + 1;
                  }
                  return contagens;
                }, {});

                return [aluno.id, {
                  presencas: participacoes.filter((participacao) => participacao.presente).length,
                  sessoesConsideradas: participacoes.length,
                  papeis,
                }];
              })
            );
            setChamadasPorSessao(chamadasMap);
            setResumosAlunos(resumos);
          } catch (error) {
            if (!ativo) return;
            setErroResumo(error instanceof Error
              ? error.message
              : 'Não foi possível carregar os dados de frequência e papéis.');
          } finally {
            if (ativo) setCarregandoResumo(false);
          }
        })();
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        setErro(error instanceof Error ? error.message : 'Não foi possível carregar os alunos da turma.');
        setCarregandoResumo(false);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [turmaId]);

  const alunoSelecionado = alunoId ? alunos.find((aluno) => aluno.id === alunoId) : undefined;

  useEffect(() => {
    if (!alunoId || !turmaId || !alunoSelecionado || carregandoResumo) return;

    let ativo = true;
    setCarregandoDesempenho(true);
    setErroDesempenho('');
    setDesempenhoAluno([]);

    Promise.all([
      avaliacaoService.buscarCriteriosDaTurma(turmaId),
      Promise.all(sessoesConcluidas.map(async (sessao) => {
        const participacao = chamadasPorSessao[sessao.id]?.participacoes
          .find((item) => item.alunoId === alunoId);
        if (!participacao) return null;

        const problema = problemasPorId[sessao.problemaId];
        const avaliacao = participacao.presente
          ? await avaliacaoService.obterAvaliacao(sessao.id, alunoId)
          : null;

        return {
          sessao,
          problemaNome: problema?.titulo ?? 'Problema',
          participacao,
          avaliacao,
        };
      })),
    ])
      .then(([criteriosTurma, desempenho]) => {
        if (!ativo) return;
        setCriterios(criteriosTurma);
        setDesempenhoAluno(
          desempenho
            .filter((item): item is DesempenhoSessaoAluno => item !== null)
            .sort((a, b) => a.sessao.dataPlanejada.localeCompare(b.sessao.dataPlanejada))
        );
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        setErroDesempenho(error instanceof Error
          ? error.message
          : 'Não foi possível carregar as notas do aluno.');
      })
      .finally(() => {
        if (ativo) setCarregandoDesempenho(false);
      });

    return () => {
      ativo = false;
    };
  }, [alunoId, alunoSelecionado, chamadasPorSessao, carregandoResumo, problemasPorId, sessoesConcluidas, turmaId]);

  const taxaFrequencia = (aluno: AlunoTurmaResponse): number | null => {
    const resumo = resumosAlunos[aluno.id];
    return resumo && resumo.sessoesConsideradas > 0
      ? Math.round((resumo.presencas / resumo.sessoesConsideradas) * 100)
      : null;
  };

  const desempenhoPorProblema = Object.entries(
    desempenhoAluno.reduce<Record<string, DesempenhoSessaoAluno[]>>((grupos, desempenho) => {
      (grupos[desempenho.problemaNome] ??= []).push(desempenho);
      return grupos;
    }, {})
  );

  const notasFinais = desempenhoAluno
    .map((item) => item.avaliacao?.notaComPapel)
    .filter((nota): nota is number => nota != null);
  const mediaGeral = notasFinais.length > 0
    ? notasFinais.reduce((total, nota) => total + nota, 0) / notasFinais.length
    : null;

  const contarPapeisDoAluno = (aluno: AlunoTurmaResponse): string[] => {
    const papeis = resumosAlunos[aluno.id]?.papeis ?? {};
    return Object.entries(papeis)
      .sort(([, totalA], [, totalB]) => totalB - totalA)
      .map(([papel, total]) => `${papel}: ${total}x`);
  };

  const abrirDetalhes = (aluno: AlunoTurmaResponse) => {
    navigate(`/turmas/${turmaId}/turma/alunos/${aluno.id}`);
  };

  const confirmarRemocao = async () => {
    if (!turmaId || !alunoParaRemover) return;
    setRemovendo(true);
    setErro('');
    try {
      await inscricaoService.expulsarAluno(turmaId, alunoParaRemover.id);
      setAlunos((atuais) => atuais.filter((aluno) => aluno.id !== alunoParaRemover.id));
      setAviso({
        mensagem: `${alunoParaRemover.nome} foi removido da turma.`,
        severidade: 'success',
      });
      setAlunoParaRemover(null);
    } catch (error) {
      setAviso({
        mensagem: error instanceof Error ? error.message : 'Não foi possível remover o aluno da turma.',
        severidade: 'error',
      });
    } finally {
      setRemovendo(false);
    }
  };

  const nomeTurma = turma?.nome || 'Turma';

  return (
    <div className="sala">
      <div className="sala__conteudo">
        <div className="titulo-linha">
          <h1 className="titulo-linha__nome">{nomeTurma}</h1>
          <nav className="abas" aria-label="Seções da turma">
            {ABAS.map((aba) => (
              <NavLink
                key={aba.rotulo}
                to={`/turmas/${turmaId}${aba.caminho}`}
                end
                className={({ isActive }) => (isActive ? 'aba aba--ativa' : 'aba')}
              >
                {aba.rotulo}
              </NavLink>
            ))}
          </nav>
        </div>

        {carregando && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress aria-label="Carregando alunos da turma" />
          </Box>
        )}

        {erro && !carregando && (
          <Alert severity="error" sx={{ mt: 3 }}>
            {erro}
          </Alert>
        )}

        {!carregando && !erro && (
          <>
            {alunoId ? (
              <Box sx={{ mt: 3 }}>
                <Button
                  startIcon={<ArrowBackRoundedIcon />}
                  onClick={() => navigate(`/turmas/${turmaId}/turma`)}
                  sx={{ mb: 2, textTransform: 'none' }}
                >
                  Voltar para os alunos
                </Button>

                {alunoSelecionado ? (
                  <Card variant="outlined" sx={{ borderRadius: 3 }}>
                    <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                      <Stack direction="row" alignItems="center" spacing={2} mb={3}>
                        <Avatar
                          src={alunoSelecionado.fotoPerfilUrl ?? undefined}
                          alt={alunoSelecionado.nome}
                          sx={{ width: 56, height: 56 }}
                        >
                          {alunoSelecionado.nome.charAt(0)}
                        </Avatar>
                        <Box>
                          <Typography variant="h6" fontWeight={700}>
                            {alunoSelecionado.nome}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Matrícula: {alunoSelecionado.matricula || 'Não informada'}
                          </Typography>
                        </Box>
                        <Chip
                          color={taxaFrequencia(alunoSelecionado) == null
                            ? 'default'
                            : (taxaFrequencia(alunoSelecionado) ?? 0) >= 75 ? 'success' : 'error'}
                          variant="outlined"
                          label={`Freq. ${taxaFrequencia(alunoSelecionado) == null
                            ? '—'
                            : `${taxaFrequencia(alunoSelecionado)}%`}`}
                        />
                      </Stack>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Média geral:{' '}
                        <Box component="strong" sx={{ color: 'text.primary' }}>
                          {formatarNota(mediaGeral)}
                        </Box>
                      </Typography>

                      {carregandoResumo && (
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                          <CircularProgress size={16} />
                          <Typography variant="body2" color="text.secondary">
                            Atualizando frequência e funções...
                          </Typography>
                        </Stack>
                      )}
                      {erroResumo && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                          Não foi possível calcular presença e funções: {erroResumo}
                        </Alert>
                      )}

                      {!erroResumo && !carregandoResumo && (
                        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
                          {contarPapeisDoAluno(alunoSelecionado).length > 0
                            ? contarPapeisDoAluno(alunoSelecionado).map((papel) => (
                              <Chip key={papel} size="small" color="info" variant="outlined" label={papel} />
                            ))
                            : <Chip size="small" variant="outlined" label="Nenhuma função registrada" />}
                        </Stack>
                      )}

                      {carregandoResumo || carregandoDesempenho ? (
                        <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} sx={{ py: 4 }}>
                          <CircularProgress size={24} />
                          <Typography color="text.secondary">
                            {carregandoResumo ? 'Carregando frequência e sessões...' : 'Carregando notas...'}
                          </Typography>
                        </Stack>
                      ) : erroDesempenho ? (
                        <Alert severity="error">{erroDesempenho}</Alert>
                      ) : erroResumo ? (
                        <Alert severity="error">
                          Os dados das sessões não foram carregados. Frequência, funções e notas por problema não estão disponíveis.
                        </Alert>
                      ) : desempenhoPorProblema.length === 0 ? (
                        <Alert severity="info">
                          {sessoesConcluidas.length === 0
                            ? 'Ainda não há sessões concluídas para exibir o desempenho deste aluno.'
                            : 'Não há participações registradas para este aluno nas sessões concluídas.'}
                        </Alert>
                      ) : (
                        <Stack spacing={2}>
                          {desempenhoPorProblema.map(([problemaNome, desempenhos]) => (
                            <Card key={problemaNome} variant="outlined" sx={{ borderRadius: 2 }}>
                              <Stack
                                direction={{ xs: 'column', sm: 'row' }}
                                alignItems={{ xs: 'flex-start', sm: 'center' }}
                                justifyContent="space-between"
                                gap={1}
                                sx={{ p: 1.5, bgcolor: '#EEF4FF', borderRadius: '8px 8px 0 0' }}
                              >
                                <Typography fontWeight={700}>{problemaNome}</Typography>
                                <Typography variant="body2" fontWeight={700} color="success.main">
                                  {desempenhos.filter((item) => item.avaliacao?.itens.length).length} avaliação(ões)
                                </Typography>
                              </Stack>

                              <Stack divider={<Divider flexItem />}>
                                {desempenhos.map(({ sessao, participacao, avaliacao }, index) => (
                                  <Box key={sessao.id} sx={{ p: 1.5 }}>
                                    <Stack
                                      direction={{ xs: 'column', sm: 'row' }}
                                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                                      justifyContent="space-between"
                                      gap={1}
                                    >
                                      <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1}>
                                        <Typography variant="body2" fontWeight={700}>
                                          Sessão {String(index + 1).padStart(2, '0')}
                                        </Typography>
                                        <Chip
                                          size="small"
                                          label={participacao.papelNome ?? 'Sem função'}
                                          color={participacao.papelNome ? 'info' : 'default'}
                                        />
                                        <Chip
                                          size="small"
                                          label={participacao.presente ? 'Presente' : 'Ausente'}
                                          color={participacao.presente ? 'success' : 'error'}
                                        />
                                        <Typography variant="caption" color="text.secondary">
                                          {new Date(`${sessao.dataPlanejada}T00:00:00`).toLocaleDateString('pt-BR')}
                                        </Typography>
                                      </Stack>
                                      <Button
                                        size="small"
                                        startIcon={<EditNoteRoundedIcon />}
                                        onClick={() => navigate(`/turmas/${turmaId}/sessoes/${sessao.id}/avaliacao`)}
                                        sx={{ textTransform: 'none', fontWeight: 700 }}
                                      >
                                        Editar notas
                                      </Button>
                                    </Stack>

                                    {participacao.observacaoIndividual?.trim() && (
                                      <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                                        <strong>Observações:</strong> {participacao.observacaoIndividual}
                                      </Typography>
                                    )}

                                    {participacao.presente && (
                                      <Box sx={{ mt: 1 }}>
                                        {avaliacao?.itens.length ? (
                                          <>
                                            <Stack spacing={0.5}>
                                              {avaliacao.itens.map((item) => (
                                                <Typography variant="body2" key={item.criterioModeloId}>
                                                  {criterios.find((criterio) => criterio.criterioModeloId === item.criterioModeloId)?.nome ?? 'Critério'}:
                                                  {' '}nível {item.nivelOrdem} ({item.percentual}%) — {formatarNota(item.valorCalculado)}
                                                </Typography>
                                              ))}
                                            </Stack>
                                            <Typography variant="body2" sx={{ mt: 0.75 }}>
                                              <strong>Nota das rubricas:</strong> {formatarNota(avaliacao.notaTutorSessao)}
                                              {' · '}<strong>Nota fixa da função:</strong> {formatarNota(avaliacao.notaFixaPapel)}
                                              {' · '}<strong>Nota final:</strong> {formatarNota(avaliacao.notaComPapel)}
                                            </Typography>
                                          </>
                                        ) : (
                                          <Typography variant="body2" color="text.secondary">
                                            Notas ainda não registradas.
                                          </Typography>
                                        )}
                                      </Box>
                                    )}
                                  </Box>
                                ))}
                              </Stack>
                            </Card>
                          ))}
                        </Stack>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <Alert severity="info">O aluno não está mais inscrito nesta turma.</Alert>
                )}
              </Box>
            ) : (
              <>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  alignItems={{ xs: 'stretch', sm: 'center' }}
                  justifyContent="space-between"
                  gap={2}
                  sx={{ mt: 3, mb: 2 }}
                >
                  <Typography
                    variant="subtitle2"
                    sx={{
                      display: 'inline-flex',
                      alignSelf: { xs: 'flex-start', sm: 'center' },
                      px: 1.5,
                      py: 0.75,
                      borderRadius: 1,
                      bgcolor: '#E8F4FC',
                      color: 'primary.main',
                      fontWeight: 700,
                    }}
                  >
                    {alunos.length} {alunos.length === 1 ? 'ALUNO' : 'ALUNOS'}
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<DownloadRoundedIcon />}
                    onClick={() =>
                      setAviso({
                        mensagem: 'A exportação das notas estará disponível quando o relatório de avaliações estiver pronto.',
                        severidade: 'info',
                      })
                    }
                    sx={{ alignSelf: { xs: 'stretch', sm: 'center' }, textTransform: 'none', fontWeight: 700 }}
                  >
                    Exportar notas
                  </Button>
                </Stack>

                {alunos.length === 0 ? (
                  <Alert severity="info">Nenhum aluno está inscrito nesta turma.</Alert>
                ) : (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                      gap: 2,
                    }}
                  >
                    {alunos.map((aluno) => (
                      <Card key={aluno.id} variant="outlined" sx={{ borderRadius: 3 }}>
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                          <Stack direction="row" alignItems="center" spacing={1.5}>
                            <Avatar
                              src={aluno.fotoPerfilUrl ?? undefined}
                              alt={aluno.nome}
                              sx={{ width: 48, height: 48 }}
                            >
                              {aluno.nome.charAt(0)}
                            </Avatar>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Typography fontWeight={700} noWrap>
                                {aluno.nome}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {aluno.matricula || 'Matrícula não informada'}
                              </Typography>
                            </Box>
                            <IconButton
                              aria-label={`Opções de ${aluno.nome}`}
                              onClick={(event) => {
                                setAlunoMenu(aluno);
                                setMenuAnchor(event.currentTarget);
                              }}
                            >
                              <MoreVertRoundedIcon />
                            </IconButton>
                          </Stack>

                          {carregandoResumo ? (
                            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 1.5 }}>
                              <CircularProgress size={16} />
                              <Typography variant="caption" color="text.secondary">
                                Carregando frequência e funções...
                              </Typography>
                            </Stack>
                          ) : erroResumo ? (
                            <Alert severity="error" sx={{ mt: 1.5, py: 0 }}>
                              Não foi possível carregar frequência e funções.
                            </Alert>
                          ) : (
                            <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mt: 1.5 }}>
                              {contarPapeisDoAluno(aluno).length > 0
                                ? contarPapeisDoAluno(aluno).map((papel) => (
                                  <Chip key={papel} size="small" color="info" variant="outlined" label={papel} />
                                ))
                                : <Chip size="small" variant="outlined" label="Funções: —" />}
                            </Stack>
                          )}

                          <Box
                            sx={{
                              mt: 1.5,
                              pt: 1.25,
                              borderTop: '1px solid',
                              borderColor: 'divider',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 1,
                            }}
                          >
                            <Typography variant="body2" fontWeight={700}>
                              Presença:{' '}
                              {taxaFrequencia(aluno) == null ? '—' : (
                                <Box
                                  component="span"
                                  sx={{ color: (taxaFrequencia(aluno) ?? 0) >= 75 ? 'success.main' : 'error.main' }}
                                >
                                  {taxaFrequencia(aluno)}%
                                </Box>
                              )}
                            </Typography>
                            <Button
                              size="small"
                              onClick={() => abrirDetalhes(aluno)}
                              sx={{ textTransform: 'none', fontWeight: 700 }}
                            >
                              Detalhes&nbsp;›
                            </Button>
                          </Box>
                        </CardContent>
                      </Card>
                    ))}
                  </Box>
                )}

                <Menu
                  anchorEl={menuAnchor}
                  open={Boolean(menuAnchor)}
                  onClose={() => {
                    setMenuAnchor(null);
                    setAlunoMenu(null);
                  }}
                >
                  <MenuItem
                    onClick={() => {
                      setAlunoParaRemover(alunoMenu);
                      setMenuAnchor(null);
                    }}
                    sx={{ color: 'error.main' }}
                  >
                    Remover da turma
                  </MenuItem>
                </Menu>
              </>
            )}
          </>
        )}

        <Dialog
          open={Boolean(alunoParaRemover)}
          onClose={() => !removendo && setAlunoParaRemover(null)}
          aria-labelledby="confirmar-remocao-aluno-titulo"
        >
          <DialogTitle id="confirmar-remocao-aluno-titulo">Remover aluno da turma?</DialogTitle>
          <DialogContent>
            Tem certeza de que deseja remover {alunoParaRemover?.nome} da turma?
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAlunoParaRemover(null)} disabled={removendo}>
              Cancelar
            </Button>
            <Button onClick={confirmarRemocao} color="error" variant="contained" disabled={removendo}>
              {removendo ? 'Removendo...' : 'Sim, remover aluno'}
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          open={Boolean(aviso)}
          autoHideDuration={5000}
          onClose={() => setAviso(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          {aviso ? (
            <Alert onClose={() => setAviso(null)} severity={aviso.severidade} variant="filled">
              {aviso.mensagem}
            </Alert>
          ) : undefined}
        </Snackbar>
      </div>
    </div>
  );
}
