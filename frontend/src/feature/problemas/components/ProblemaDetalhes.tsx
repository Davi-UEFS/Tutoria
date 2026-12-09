import { useEffect, useState } from 'react';
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlined';
import { NavLink, useNavigate, useParams } from 'react-router-dom';

// Hooks do TanStack Query
import { useBuscarProblemaPorId } from '../../../shared/hooks/query/useBuscarProblemaPorId';
import { useBuscarSessoesDoProblema } from '../../../shared/hooks/query/useBuscarSessoesDoProblema';
import { useBuscarTodasSessoesDaTurma } from '../../../shared/hooks/query/useBuscarTodasSessoesDaTurma';
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useBuscarFeedbackColetivo } from '../../../shared/hooks/query/useBuscarFeedbackColetivo';
import { useRegistrarFeedbackColetivo } from '../../../shared/hooks/create/useRegistrarFeedbackColetivo';

import { detalhesProblemaService, type IndicadoresProblema } from '../../../shared/services/detalhesProblemaService';
import { SessaoCard } from '../../../shared/components/SessaoCard';
import { TextoFeedbackColetivo } from '../../../shared/components/TextoFeedbackColetivo';
import { obterNumeroSessaoNaTurma } from '../../../shared/utils/numeroSessao';
import PaginationComponent from '../../../shared/components/PaginationComponent';
import '../../turmas/pages/SalaGeralPage.css';
import './ProblemaDetalhes.css';

const formatarData = (data: string) => data ? data.split('-').reverse().join('/') : 'Data não informada';
const formatarNumero = (numero: number | null, casas = 1) => numero === null ? '—' : numero.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas });

export default function ProblemaDetalhes() {
  const { turmaId, id } = useParams<{ turmaId: string; id: string }>();
  const navigate = useNavigate();
  const base = `/turmas/${turmaId}`;

  // Paginação das sessões do problema
  const [paginaAtual, setPaginaAtual] = useState(0);
  const [tamanhoPagina] = useState(8);

  // Consultas reativas com TanStack Query
  const { data: problema, isLoading: carregandoProblema, error: erroProblema } = useBuscarProblemaPorId(id || '');
  const { data: sessoesPaginadas, isLoading: carregandoSessoes, error: erroSessoes } = useBuscarSessoesDoProblema(id || '', paginaAtual, tamanhoPagina, Boolean(id));
  const { data: todasSessoes = [], isLoading: carregandoTodasSessoes, error: erroTodasSessoes } = useBuscarTodasSessoesDaTurma(turmaId || '');
  const { data: turma, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(turmaId || '');
  const { data: feedback, isLoading: carregandoFeedback, error: erroFeedbackQuery } = useBuscarFeedbackColetivo(id || '');

  const registrarFeedback = useRegistrarFeedbackColetivo();

  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [textoFeedback, setTextoFeedback] = useState('');
  const [salvandoFeedback, setSalvandoFeedback] = useState(false);
  const [erroFeedbackAcao, setErroFeedbackAcao] = useState<string | null>(null);

  const [indicadores, setIndicadores] = useState<IndicadoresProblema>({ media: null, frequencia: null, avisos: [] });
  const [carregandoIndicadores, setCarregandoIndicadores] = useState(false);

  const sessoes = sessoesPaginadas?.content ?? [];
  const totalPaginas = sessoesPaginadas?.totalPages ?? 0;

  useEffect(() => {
    if (!turmaId || !id || carregandoSessoes) return;

    let ativo = true;
    setCarregandoIndicadores(true);

    detalhesProblemaService
      .carregarIndicadores(turmaId, id, sessoesPaginadas?.content ?? [])
      .then(resultado => {
        if (ativo) setIndicadores(resultado);
      })
      .finally(() => {
        if (ativo) setCarregandoIndicadores(false);
      });

    return () => {
      ativo = false;
    };
  }, [turmaId, id, carregandoSessoes, sessoesPaginadas]);

  const concluidas = sessoes.filter(sessao => sessao.status === 'CONCLUIDA').length;
  const concluido = sessoes.length > 0 && concluidas === sessoes.length;
  const status = sessoes.length === 0 ? 'Sem sessões' : concluido ? 'Concluída' : sessoes.some(sessao => sessao.status === 'EM_ANDAMENTO') || concluidas > 0 ? 'Em andamento' : 'Planejada';

  const erro = erroProblema || (!carregandoProblema && !problema)
    ? 'Problema não encontrado ou ocorreu um erro na requisição.'
    : erroSessoes || erroTodasSessoes || erroTurma || erroFeedbackQuery;
  const carregando = carregandoProblema || carregandoSessoes || carregandoTodasSessoes || carregandoTurma;

  function abrirSessao(sessaoId: string) {
    navigate(`${base}/sessoes?detalhes=${encodeURIComponent(sessaoId)}`);
  }

  async function salvarFeedback() {
    if (!id || !textoFeedback.trim() || salvandoFeedback || !turma?.ativa) return;

    setSalvandoFeedback(true);
    setErroFeedbackAcao(null);
    try {
      await registrarFeedback.mutateAsync({
        problemaId: id,
        texto: textoFeedback
      });
      setTextoFeedback('');
      setDialogoAberto(false);
    } catch (error) {
      setErroFeedbackAcao(error instanceof Error ? error.message : 'Não foi possível salvar o feedback coletivo.');
    } finally {
      setSalvandoFeedback(false);
    }
  }

  const abas = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
    { rotulo: 'Turma', caminho: '/turma' },
  ];

  return (
    <div className="sala problema-detalhes">
      <div className="sala__conteudo">
        <div className="titulo-linha problema-detalhes__navegacao">
          <h1 className="titulo-linha__nome">{turma?.nome || 'Detalhes do problema'}</h1>
          <nav className="abas" aria-label="Seções da turma">
            {abas.map(aba => (
              <NavLink
                key={aba.rotulo}
                to={`${base}${aba.caminho}`}
                end
                className={aba.caminho === '/problemas' ? 'aba aba--ativa' : 'aba'}
              >
                {aba.rotulo}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="problema-detalhes__conteudo">
          <header className="problema-detalhes__cabecalho">
            <IconButton aria-label="Voltar para problemas" onClick={() => navigate(`${base}/problemas`)} color="primary">
              <ArrowBackIcon />
            </IconButton>
            <h2>{problema?.titulo ?? 'Detalhes do problema'}</h2>
          </header>

          {carregando ? (
            <Stack alignItems="center" spacing={2} sx={{ py: 6 }}>
              <CircularProgress size={30} />
              <Typography>Carregando dados do problema...</Typography>
            </Stack>
          ) : erro ? (
            <Alert severity="error">
              {erro instanceof Error ? erro.message : erro}
            </Alert>
          ) : problema && (
            <>
              <section className="problema-detalhes__painel" aria-label="Resumo do problema">
                <div className="problema-detalhes__metadados">
                  <span className={`problema-detalhes__status${concluido ? ' problema-detalhes__status--concluido' : ''}`}>{status}</span>
                  <span className="problema-detalhes__periodo"><CalendarMonthIcon />{formatarData(problema.dataInicio)} a {formatarData(problema.dataFim)}</span>
                </div>
                <h3>{problema.titulo}</h3>

                <div className="problema-detalhes__indicadores" aria-busy={carregandoIndicadores}>
                  <div className="problema-detalhes__indicador problema-detalhes__indicador--nota"><strong>{carregandoIndicadores ? '…' : formatarNumero(indicadores.media)}<small>/10</small></strong><span>Média final</span></div>
                  <div className="problema-detalhes__indicador problema-detalhes__indicador--presenca"><strong>{carregandoIndicadores ? '…' : indicadores.frequencia === null ? '—' : `${formatarNumero(indicadores.frequencia, 0)}%`}</strong><span>Presença média</span></div>
                  <div className="problema-detalhes__indicador problema-detalhes__indicador--sessoes"><strong>{String(concluidas).padStart(2, '0')}/{String(sessoesPaginadas?.totalElements ?? 0).padStart(2, '0')}</strong><span>Sessões</span></div>
                </div>
                <p className="problema-detalhes__legenda">Média das notas disponíveis dos alunos. Presença nas participações registradas em sessões concluídas. “—” indica dado indisponível.</p>
                {indicadores.avisos.map(aviso => <Alert severity="warning" key={aviso} sx={{ mt: 1 }}>{aviso}</Alert>)}
              </section>

              <section className="problema-detalhes__painel problema-detalhes__feedback" aria-labelledby="feedback-coletivo-titulo">
                <h3 id="feedback-coletivo-titulo"><ChatBubbleOutlineIcon />Feedback Coletivo</h3>
                {carregandoFeedback ? (
                  <Stack alignItems="center" sx={{ py: 1 }}><CircularProgress size={22} /></Stack>
                ) : feedback?.texto ? (
                  <TextoFeedbackColetivo className="problema-detalhes__texto-feedback" texto={feedback.texto} />
                ) : feedback?.todasSessoesConcluidas ? (
                  <>
                    <p>Sem feedback coletivo disponível.</p>
                    <Button fullWidth variant="contained" disabled={!turma?.ativa} onClick={() => { setErroFeedbackAcao(null); setDialogoAberto(true); }} sx={{ borderRadius: 3, textTransform: 'none', py: 1.25, fontSize: 16 }}>Realizar feedback</Button>
                  </>
                ) : (
                  <p className="problema-detalhes__feedback-bloqueado">Não é possível realizar o feedback. Conclua todas as sessões primeiro.</p>
                )}
                {erroFeedbackAcao && <Alert severity="error" sx={{ mt: 1 }}>{erroFeedbackAcao}</Alert>}
              </section>

              <section aria-labelledby="sessoes-atreladas-titulo">
                <h3 id="sessoes-atreladas-titulo" className="problema-detalhes__titulo-sessoes">Sessões Atreladas</h3>
                {sessoes.length === 0 ? (
                  <Alert severity="info">Nenhuma sessão vinculada a este problema.</Alert>
                ) : (
                  <>
                    <div className="problema-detalhes__sessoes">
                      {sessoes.map((sessao) => {
                        const numeroSessao = obterNumeroSessaoNaTurma(todasSessoes, sessao.id);
                        return (
                          <SessaoCard
                            key={sessao.id}
                            sessao={sessao}
                            titulo={numeroSessao === null ? 'Sessão' : `Sessão ${String(numeroSessao).padStart(2, '0')}`}
                            nomeProblema={problema.titulo}
                            onDetails={abrirSessao}
                          />
                        );
                      })}
                    </div>
                    <PaginationComponent
                      paginaAtual={paginaAtual}
                      totalPaginas={totalPaginas}
                      onChange={setPaginaAtual}
                    />
                  </>
                )}
              </section>
            </>
          )}
        </div>
      </div>

      <Dialog open={dialogoAberto} onClose={() => !salvandoFeedback && setDialogoAberto(false)} fullWidth maxWidth="sm" aria-labelledby="realizar-feedback-titulo">
        <DialogTitle id="realizar-feedback-titulo">Realizar feedback coletivo</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Registre uma avaliação geral da turma para este problema. Após salvar, o feedback não poderá ser alterado ou excluído.
          </Typography>
          <TextField
            autoFocus fullWidth multiline minRows={5} label="Feedback coletivo" value={textoFeedback}
            onChange={evento => setTextoFeedback(evento.target.value)} disabled={salvandoFeedback || !turma?.ativa}
            inputProps={{ maxLength: 3000 }} helperText={`${textoFeedback.length}/3000`}
          />
          {erroFeedbackAcao && <Alert severity="error" sx={{ mt: 2 }}>{erroFeedbackAcao}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogoAberto(false)} disabled={salvandoFeedback}>Cancelar</Button>
          <Button variant="contained" onClick={() => void salvarFeedback()} disabled={!textoFeedback.trim() || salvandoFeedback || !turma?.ativa}>
            {salvandoFeedback ? 'Salvando...' : 'Salvar feedback'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
