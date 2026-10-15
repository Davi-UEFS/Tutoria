import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Snackbar, Stack, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import CodigoConvite from '../components/CodigoConvite';
import DistribuicaoDesempenhoCard from '../components/DistribuicaoDesempenhoCard';
import EvolucaoPorProblemaCard from '../components/EvolucaoPorProblemaCard';
import { IconBook, IconGraduationCap, IconSettings, IconTrendingUp } from '../components/icons';
import { useSalaGeral } from '../hooks/useSalaGeral';
import { turmaService } from '../services/turmaService';
import { formatarNota } from '../utils/formatar';
import './SalaGeralPage.css';

// TODO: ajustar os caminhos das outras abas quando as telas existirem.
const ABAS = [
  { rotulo: 'Geral', caminho: '' },
  { rotulo: 'Problemas', caminho: '/problemas' },
  { rotulo: 'Sessões', caminho: '/sessoes' },
  { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
  { rotulo: 'Turma', caminho: '/turma' },
];

export default function SalaGeralPage() {
  const { turmaId } = useParams<{ turmaId: string }>();
  const { data, loading, erro } = useSalaGeral(turmaId);
  const navigate = useNavigate();
  const [configuracoesAbertas, setConfiguracoesAbertas] = useState(false);
  const [confirmarArquivamento, setConfirmarArquivamento] = useState(false);
  const [arquivando, setArquivando] = useState(false);
  const [erroAcao, setErroAcao] = useState('');
  const base = `/turmas/${turmaId}`;

  return (
    <div className="sala">
      <div className="sala__conteudo">
        {loading && (
          <p className="sala__estado" role="status">
            Carregando sala…
          </p>
        )}
        {erro && !loading && (
          <p className="sala__estado sala__estado--erro" role="alert">
            {erro}
          </p>
        )}

        {data && !loading && (
          <>
            <div className="titulo-linha">
              <h1 className="titulo-linha__nome">{data.turma.nome}</h1>
              <nav className="abas" aria-label="Seções da turma">
                {ABAS.map((aba) => (
                  <Link
                    key={aba.rotulo}
                    to={`${base}${aba.caminho}`}
                    className={aba.caminho === '' ? 'aba aba--ativa' : 'aba'}
                    aria-current={aba.caminho === '' ? 'page' : undefined}
                  >
                    {aba.rotulo}
                  </Link>
                ))}
              </nav>
            </div>

            <section className="banner" aria-label="Resumo da turma">
              <div className="banner__turma">
                <span className="banner__semestre">Semestre · {data.turma.semestre}</span>
                <div className="banner__nome">
                  <IconGraduationCap width={22} height={22} />
                  {data.turma.nome}
                </div>
              </div>

              <div className="banner__direita">
                <span className={data.turma.ativa ? 'banner__status' : 'banner__status banner__status--inativa'}>
                  {data.turma.ativa ? 'Ativa' : 'Inativa'}
                </span>
                <CodigoConvite codigo={data.turma.codigoConvite} linkAcesso={data.turma.linkAcesso} />
              </div>
            </section>

            <section className="stats" aria-label="Indicadores da turma">
              <article className="stat">
                <IconTrendingUp className="stat__icone" width={16} height={16} />
                <strong className="stat__valor">{formatarNota(data.metricas.mediaTurma)}</strong>
                <span className="stat__rotulo">Média turma</span>
              </article>
              <article className="stat">
                <strong className="stat__valor">{data.metricas.presenca}%</strong>
                <span className="stat__rotulo">Presença</span>
              </article>
              <article className="stat">
                <strong className="stat__valor">{data.metricas.sessoesConcluidas}</strong>
                <span className="stat__rotulo">Sessões concluídas</span>
              </article>
            </section>

            <section className="paineis">
              <EvolucaoPorProblemaCard
                ordemProblemas={data.metricas.evolucao.ordemProblemas}
                pontos={data.metricas.evolucao.pontos}
              />
              <DistribuicaoDesempenhoCard distribuicao={data.metricas.distribuicao} />
            </section>

            <div className="acoes">
              <button
                type="button"
                className="acoes__config"
                onClick={() => setConfiguracoesAbertas(true)}
              >
                <IconSettings width={17} height={17} />
                Configurações
              </button>
              {/* TODO: ligar à geração de relatório */}
              <button type="button" className="acoes__relatorio">
                <IconBook width={18} height={18} />
                Gerar Relatório
              </button>
            </div>

            <Dialog
              open={configuracoesAbertas}
              onClose={() => setConfiguracoesAbertas(false)}
              fullWidth
              maxWidth="sm"
              aria-labelledby="configuracoes-turma-titulo"
            >
              <DialogTitle id="configuracoes-turma-titulo">Configurações da turma</DialogTitle>
              <DialogContent sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Stack spacing={0.3}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Editar turma</Typography>
                      <Typography variant="caption" color="textSecondary">Alterar os dados cadastrados da turma.</Typography>
                    </Stack>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => navigate(`${base}/editar`)}
                    >
                      Editar
                    </Button>
                  </CardContent>
                </Card>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Stack spacing={0.3}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Excluir turma</Typography>
                      <Typography variant="caption" color="textSecondary">Arquivar a turma e impedir novos acessos.</Typography>
                    </Stack>
                    <Button
                      color="error"
                      variant="contained"
                      size="small"
                      startIcon={<DeleteIcon />}
                      onClick={() => {
                        setConfiguracoesAbertas(false);
                        setConfirmarArquivamento(true);
                      }}
                    >
                      Excluir
                    </Button>
                  </CardContent>
                </Card>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setConfiguracoesAbertas(false)}>Fechar</Button>
              </DialogActions>
            </Dialog>

            <Dialog
              open={confirmarArquivamento}
              onClose={() => !arquivando && setConfirmarArquivamento(false)}
              aria-labelledby="confirmar-arquivamento-titulo"
            >
              <DialogTitle id="confirmar-arquivamento-titulo">Arquivar turma?</DialogTitle>
              <DialogContent>
                Esta turma será arquivada e não será possível recuperá-la. Deseja continuar?
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setConfirmarArquivamento(false)} disabled={arquivando}>
                  Cancelar
                </Button>
                <Button
                  color="error"
                  variant="contained"
                  disabled={arquivando}
                  onClick={async () => {
                    if (!turmaId) return;
                    setArquivando(true);
                    setErroAcao('');
                    try {
                      await turmaService.arquivarTurma(turmaId);
                      navigate('/home-tutor');
                    } catch (error) {
                      setErroAcao(error instanceof Error ? error.message : 'Não foi possível arquivar a turma.');
                    } finally {
                      setArquivando(false);
                    }
                  }}
                >
                  {arquivando ? 'Arquivando…' : 'Arquivar turma'}
                </Button>
              </DialogActions>
            </Dialog>

            <Snackbar open={Boolean(erroAcao)} autoHideDuration={6000} onClose={() => setErroAcao('')}>
              <Alert severity="error" onClose={() => setErroAcao('')}>{erroAcao}</Alert>
            </Snackbar>
          </>
        )}
      </div>
    </div>
  );
}
