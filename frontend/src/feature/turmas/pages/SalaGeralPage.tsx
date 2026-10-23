import { useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Snackbar, Stack, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import CodigoConvite from '../components/CodigoConvite';
import SalaGeralIndicadores from '../components/SalaGeralIndicadores';
import { IconGraduationCap, IconSettings } from '../components/icons';
import { useSalaGeral } from '../hooks/useSalaGeral';
import { turmaService } from '../services/turmaService';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import GerarRelatorioDialog from '../components/GerarRelatorioDialog';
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
  const [relatorioAberto, setRelatorioAberto] = useState(false);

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
                  <NavLink
                    key={aba.rotulo}
                    to={`${base}${aba.caminho}`}
                    end
                    className={({ isActive }) => (isActive ? 'aba aba--ativa' : 'aba')}
                  >
                    {aba.rotulo}
                  </NavLink>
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

            <SalaGeralIndicadores metricas={data.metricas} />

            <div className="acoes">
              <button
                type="button"
                className="acoes__config"
                onClick={() => setConfiguracoesAbertas(true)}
              >
                <IconSettings width={17} height={17} />
                Configurações
              </button>

              <Button
                variant="contained"
                disableElevation
                startIcon={<DescriptionOutlinedIcon />}
                onClick={() => setRelatorioAberto(true)}
              >
                Gerar Relatório
              </Button>
            </div>

            {relatorioAberto && (
              <GerarRelatorioDialog
                open={relatorioAberto}
                onClose={() => setRelatorioAberto(false)}
                turmaId={data.turma.id}
              />
            )}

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
                  <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Stack spacing={0.3} sx={{ flex: '1 1 180px', minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Editar turma</Typography>
                      <Typography variant="caption" color="textSecondary">Alterar os dados cadastrados da turma.</Typography>
                    </Stack>
                    <Button
                      variant="outlined"
                      size="small"
                      sx={{ width: 100, minWidth: 100, height: 36, flexShrink: 0, whiteSpace: 'nowrap', ml: 'auto' }}
                      onClick={() => navigate(`${base}/editar`)}
                    >
                      Editar
                    </Button>
                  </CardContent>
                </Card>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Stack spacing={0.3} sx={{ flex: '1 1 180px', minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Excluir turma</Typography>
                      <Typography variant="caption" color="textSecondary">Arquivar a turma e impedir novos acessos.</Typography>
                    </Stack>
                    <Button
                      color="error"
                      variant="contained"
                      size="small"
                      startIcon={<DeleteIcon />}
                      sx={{ width: 100, minWidth: 100, height: 36, flexShrink: 0, whiteSpace: 'nowrap', ml: 'auto' }}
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
