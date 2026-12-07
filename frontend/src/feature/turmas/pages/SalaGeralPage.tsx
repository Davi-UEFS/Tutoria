import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import CodigoConvite from '../components/CodigoConvite';
import SalaGeralIndicadores from '../components/SalaGeralIndicadores';
import { IconGraduationCap, IconSettings } from '../components/icons';
import { useSalaGeral } from '../hooks/useSalaGeral';
import { useArquivarTurma } from '../../../shared/hooks/delete/useArquivarTurma';
import { TurmaNavegacao } from '../components/TurmaNavegacao';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import GerarRelatorioDialog from '../components/GerarRelatorioDialog';
import './SalaGeralPage.css';
import { FeedbackSnackbar } from '../../../shared/components/FeedbackSnackbar';
import { rolarParaInicio } from '../../../shared/utils/ui';
import { useQueryClient } from '@tanstack/react-query';

export default function SalaGeralPage() {
  const { turmaId } = useParams<{ turmaId: string }>();
  const navigate = useNavigate();

  const { data, loading, erro } = useSalaGeral(turmaId);
  const arquivarTurma = useArquivarTurma();

  const [configuracoesAbertas, setConfiguracoesAbertas] = useState(false);
  const [confirmarArquivamento, setConfirmarArquivamento] = useState(false);
  const [nomeParaConfirmar, setNomeParaConfirmar] = useState('');
  const [arquivando, setArquivando] = useState(false);
  const [erroAcao, setErroAcao] = useState('');
  const [erroFeedback, setErroFeedback] = useState('');
  const base = `/turmas/${turmaId}`;
  const [relatorioAberto, setRelatorioAberto] = useState(false);

  const queryClient = useQueryClient();

  useEffect(() => {
    if (erro && !loading) {
      setErroFeedback(erro);
    }
  }, [erro, loading]);

  return (
    <div className="sala">
      <div className="sala__conteudo">
        <TurmaNavegacao turmaId={turmaId} />

        {loading && (
          <p className="sala__estado" role="status">
            Carregando sala…
          </p>
        )}
        {data && !loading && (
          <>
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
              <DialogContent sx={{ display: 'grid', gap: 1.5 }}>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, p: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 1.5, sm: 2 } } }}>
                    <Stack spacing={0.3} sx={{ flex: '1 1 180px', minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Editar turma</Typography>
                      <Typography variant="caption" color="textSecondary">Alterar os dados cadastrados da turma.</Typography>
                    </Stack>
                    <Button
                      variant="outlined"
                      size="small"
                      disabled={!data.turma.ativa}
                      sx={{ width: 100, minWidth: 100, height: 36, flexShrink: 0, whiteSpace: 'nowrap', ml: 'auto' }}
                      onClick={() => navigate(`${base}/editar`)}
                    >
                      Editar
                    </Button>
                  </CardContent>
                </Card>
                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, p: { xs: 1.5, sm: 2 }, '&:last-child': { pb: { xs: 1.5, sm: 2 } } }}>
                    <Stack spacing={0.3} sx={{ flex: '1 1 180px', minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>Arquivar turma</Typography>
                      <Typography variant="caption" color="textSecondary">Encerrar a turma e manter o histórico disponível para consulta.</Typography>
                    </Stack>
                    <Button
                      color="error"
                      variant="contained"
                      size="small"
                      startIcon={<ArchiveOutlinedIcon />}
                      disabled={!data.turma.ativa}
                      sx={{ width: 100, minWidth: 100, height: 36, flexShrink: 0, whiteSpace: 'nowrap', ml: 'auto' }}
                      onClick={() => {
                        setConfiguracoesAbertas(false);
                        setNomeParaConfirmar('');
                        setConfirmarArquivamento(true);
                      }}
                    >
                      Arquivar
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
              onClose={() => {
                if (!arquivando) {
                  setConfirmarArquivamento(false);
                  setNomeParaConfirmar('');
                }
              }}
              fullWidth
              maxWidth="xs"
              aria-labelledby="confirmar-arquivamento-titulo"
            >
              <DialogTitle id="confirmar-arquivamento-titulo">Arquivar turma?</DialogTitle>
              <DialogContent sx={{ display: 'grid', gap: 2 }}>
                <Typography>
                  Esta turma será arquivada e não será possível recuperá-la. Para confirmar, digite exatamente o nome abaixo, respeitando maiúsculas e minúsculas:
                </Typography>
                <Box
                  sx={{
                    px: 1.5,
                    py: 1,
                    border: '1px solid',
                    borderColor: 'error.main',
                    borderLeftWidth: 4,
                    borderRadius: 1,
                    bgcolor: 'action.hover',
                    overflowWrap: 'anywhere',
                  }}
                >
                  <Typography variant="subtitle1" fontWeight="bold">
                    {data.turma.nome}
                  </Typography>
                </Box>
                <TextField
                  autoFocus
                  fullWidth
                  label="Nome da turma"
                  helperText="Digite o nome destacado acima para habilitar o arquivamento."
                  value={nomeParaConfirmar}
                  onChange={event => setNomeParaConfirmar(event.target.value)}
                />
              </DialogContent>
              <DialogActions>
                <Button
                  onClick={() => {
                    setConfirmarArquivamento(false);
                    setNomeParaConfirmar('');
                  }}
                  disabled={arquivando}
                >
                  Cancelar
                </Button>
                <Button
                  color="error"
                  variant="contained"
                  disabled={!data.turma.ativa || arquivando || nomeParaConfirmar.trim() !== data.turma.nome}
                  onClick={async () => {
                    if (!turmaId || !data.turma.ativa || nomeParaConfirmar.trim() !== data.turma.nome) return;
                    setArquivando(true);
                    setErroAcao('');
                    try {
                      await arquivarTurma.mutateAsync(turmaId);
                      await queryClient.invalidateQueries({ queryKey: ['turmas'] });
                      rolarParaInicio();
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

            <FeedbackSnackbar message={erroAcao || erroFeedback || null} onClose={() => {
              setErroAcao('');
              setErroFeedback('');
            }} />
          </>
        )}
      </div>
    </div>
  );
}
