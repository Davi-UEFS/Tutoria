import { useEffect, useState } from 'react';
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, TextField, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlined';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { buscarProblemaPorId, type Problema } from '../../../shared/services/problemasService';
import { listarSessoesPorProblema, type Sessao } from '../../../shared/services/sessaoService';
import { detalhesProblemaService, type IndicadoresProblema } from '../../../shared/services/detalhesProblemaService';
import { feedbackColetivoService, type FeedbackColetivo } from '../../../shared/services/feedbackColetivoService';
import { SessaoCard } from '../../../shared/components/SessaoCard';
import '../../turmas/pages/SalaGeralPage.css';
import './ProblemaDetalhes.css';

interface Props {
  buscarTurma: (id: string) => Promise<{ nome: string; professorNome?: string }>;
}

const formatarData = (data: string) => data ? data.split('-').reverse().join('/') : 'Data não informada';
const formatarNumero = (numero: number | null, casas = 1) => numero === null ? '—' : numero.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas });

export default function ProblemaDetalhes({ buscarTurma }: Props) {
  const { turmaId, id } = useParams<{ turmaId: string; id: string }>();
  const navigate = useNavigate();
  const base = `/turmas/${turmaId}`;
  const [problema, setProblema] = useState<Problema | null>(null);
  const [turma, setTurma] = useState({ nome: '', professorNome: '' });
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [indicadores, setIndicadores] = useState<IndicadoresProblema>({ media: null, frequencia: null, avisos: [] });
  const [carregandoIndicadores, setCarregandoIndicadores] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackColetivo | null>(null);
  const [carregandoFeedback, setCarregandoFeedback] = useState(true);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [textoFeedback, setTextoFeedback] = useState('');
  const [salvandoFeedback, setSalvandoFeedback] = useState(false);
  const [erroFeedback, setErroFeedback] = useState('');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setCarregandoIndicadores(true);
    setErro('');
    setIndicadores({ media: null, frequencia: null, avisos: [] });
    setFeedback(null);
    setCarregandoFeedback(true);
    async function carregar() {
      if (!id || !turmaId) throw new Error('Problema ou turma não identificado.');
      const [dadosProblema, primeiraPagina, dadosTurma] = await Promise.all([
        buscarProblemaPorId(id), listarSessoesPorProblema(id, 0, 100), buscarTurma(turmaId),
      ]);
      if (!dadosProblema) throw new Error('Problema não encontrado.');
      const todasSessoes = [...primeiraPagina.content];
      for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina += 1) {
        const resultado = await listarSessoesPorProblema(id, pagina, 100);
        todasSessoes.push(...resultado.content);
      }
      todasSessoes.sort((a, b) => a.dataPlanejada.localeCompare(b.dataPlanejada));
      if (!ativo) return;
      setProblema(dadosProblema);
      setTurma({ nome: dadosTurma.nome, professorNome: dadosTurma.professorNome ?? 'Tutor(a)' });
      setSessoes(todasSessoes);
      setCarregando(false);
      try {
        const resultado = await detalhesProblemaService.carregarIndicadores(turmaId, id, todasSessoes);
        if (ativo) setIndicadores(resultado);
      } catch {
        if (ativo) setIndicadores({ media: null, frequencia: null, avisos: ['Não foi possível carregar os indicadores do problema.'] });
      } finally {
        if (ativo) setCarregandoIndicadores(false);
      }
      try {
        const resultado = await feedbackColetivoService.consultar(id);
        if (ativo) setFeedback(resultado);
      } catch {
        if (ativo) setErroFeedback('Não foi possível carregar o feedback coletivo.');
      } finally {
        if (ativo) setCarregandoFeedback(false);
      }
    }
    void carregar().catch(() => {
      if (!ativo) return;
      setErro('Problema não encontrado ou ocorreu um erro na requisição.');
      setCarregando(false);
      setCarregandoIndicadores(false);
    });
    return () => { ativo = false; };
  }, [id, turmaId, buscarTurma, tentativa]);

  function abrirSessao(sessaoId: string) {
    navigate(`${base}/sessoes/${sessaoId}/avaliacao`);
  }

  async function salvarFeedback() {
    if (!id || !textoFeedback.trim() || salvandoFeedback) return;

    setSalvandoFeedback(true);
    setErroFeedback('');
    try {
      const resultado = await feedbackColetivoService.registrar(id, textoFeedback);
      setFeedback(resultado);
      setTextoFeedback('');
      setDialogoAberto(false);
    } catch (error) {
      setErroFeedback(error instanceof Error ? error.message : 'Não foi possível salvar o feedback coletivo.');
    } finally {
      setSalvandoFeedback(false);
    }
  }

  const concluidas = sessoes.filter(sessao => sessao.status === 'CONCLUIDA').length;
  const concluido = sessoes.length > 0 && concluidas === sessoes.length;
  const status = !sessoes.length ? 'Sem sessões' : concluido ? 'Concluída' : sessoes.some(sessao => sessao.status === 'EM_ANDAMENTO') || concluidas > 0 ? 'Em andamento' : 'Planejada';
  const abas = [
    { rotulo: 'Geral', caminho: '' }, { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
    { rotulo: 'Turma', caminho: '/turma' },
  ];

  return (
    <div className="sala problema-detalhes">
      <div className="sala__conteudo">
        <div className="titulo-linha problema-detalhes__navegacao">
          <h1 className="titulo-linha__nome">{turma.nome || 'Detalhes do problema'}</h1>
          <nav className="abas" aria-label="Seções da turma">
            {abas.map(aba => <NavLink key={aba.rotulo} to={`${base}${aba.caminho}`} end className={aba.caminho === '/problemas' ? 'aba aba--ativa' : 'aba'}>{aba.rotulo}</NavLink>)}
          </nav>
        </div>
        <div className="problema-detalhes__conteudo">
          <header className="problema-detalhes__cabecalho">
            <IconButton aria-label="Voltar para problemas" onClick={() => navigate(`${base}/problemas`)} color="primary"><ArrowBackIcon /></IconButton>
            <h2>{problema?.titulo ?? 'Detalhes do problema'}</h2>
          </header>
          {carregando ? <Stack alignItems="center" spacing={2} sx={{ py: 6 }}><CircularProgress size={30} /><Typography>Carregando dados do problema...</Typography></Stack> : erro ? <Alert severity="error" action={<Button onClick={() => setTentativa(valor => valor + 1)}>Tentar novamente</Button>}>{erro}</Alert> : problema && <>
            <section className="problema-detalhes__painel" aria-label="Resumo do problema">
              <div className="problema-detalhes__metadados">
                <span className={`problema-detalhes__status${concluido ? ' problema-detalhes__status--concluido' : ''}`}>{status}</span>
                <span className="problema-detalhes__periodo"><CalendarMonthIcon />{formatarData(problema.dataInicio)} a {formatarData(problema.dataFim)}</span>
              </div>
              <h3>{problema.titulo}</h3>
              <div className="problema-detalhes__contexto">Contexto ainda não disponibilizado.</div>
              <div className="problema-detalhes__indicadores" aria-busy={carregandoIndicadores}>
                <div className="problema-detalhes__indicador problema-detalhes__indicador--nota"><strong>{carregandoIndicadores ? '…' : formatarNumero(indicadores.media)}<small>/10</small></strong><span>Média final</span></div>
                <div className="problema-detalhes__indicador problema-detalhes__indicador--presenca"><strong>{carregandoIndicadores ? '…' : indicadores.frequencia === null ? '—' : `${formatarNumero(indicadores.frequencia, 0)}%`}</strong><span>Presença média</span></div>
                <div className="problema-detalhes__indicador problema-detalhes__indicador--sessoes"><strong>{String(concluidas).padStart(2, '0')}/{String(sessoes.length).padStart(2, '0')}</strong><span>Sessões</span></div>
              </div>
              <p className="problema-detalhes__legenda">Média das notas disponíveis dos alunos. Presença nas participações registradas em sessões concluídas. “—” indica dado indisponível.</p>
              {indicadores.avisos.map(aviso => <Alert severity="warning" key={aviso} sx={{ mt: 1 }}>{aviso}</Alert>)}
            </section>
            <section className="problema-detalhes__painel problema-detalhes__feedback" aria-labelledby="feedback-coletivo-titulo">
              <h3 id="feedback-coletivo-titulo"><ChatBubbleOutlineIcon />Feedback Coletivo</h3>
              {carregandoFeedback ? <Stack alignItems="center" sx={{ py: 1 }}><CircularProgress size={22} /></Stack> : feedback?.texto ? (
                <p className="problema-detalhes__texto-feedback">{feedback.texto}</p>
              ) : feedback?.todasSessoesConcluidas ? <>
                <p>Sem feedback coletivo disponível.</p>
                <Button fullWidth variant="contained" onClick={() => { setErroFeedback(''); setDialogoAberto(true); }} sx={{ borderRadius: 3, textTransform: 'none', py: 1.25, fontSize: 16 }}>Realizar feedback</Button>
              </> : <p className="problema-detalhes__feedback-bloqueado">Não é possível realizar o feedback. Conclua todas as sessões primeiro.</p>}
              {erroFeedback && !dialogoAberto && <Alert severity="error" sx={{ mt: 1 }}>{erroFeedback}</Alert>}
            </section>
            <section aria-labelledby="sessoes-atreladas-titulo">
              <h3 id="sessoes-atreladas-titulo" className="problema-detalhes__titulo-sessoes">Sessões Atreladas</h3>
              {!sessoes.length ? <Alert severity="info">Nenhuma sessão vinculada a este problema.</Alert> : <div className="problema-detalhes__sessoes">
                {sessoes.map((sessao, indice) => <SessaoCard key={sessao.id} sessao={sessao} titulo={`Sessão ${String(indice + 1).padStart(2, '0')}`} nomeProblema={problema.titulo} onDetails={abrirSessao} />)}
              </div>}
            </section>
          </>}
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
            onChange={evento => setTextoFeedback(evento.target.value)} disabled={salvandoFeedback}
            inputProps={{ maxLength: 3000 }} helperText={`${textoFeedback.length}/3000`}
          />
          {erroFeedback && <Alert severity="error" sx={{ mt: 2 }}>{erroFeedback}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogoAberto(false)} disabled={salvandoFeedback}>Cancelar</Button>
          <Button variant="contained" onClick={() => void salvarFeedback()} disabled={!textoFeedback.trim() || salvandoFeedback}>
            {salvandoFeedback ? 'Salvando...' : 'Salvar feedback'}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
