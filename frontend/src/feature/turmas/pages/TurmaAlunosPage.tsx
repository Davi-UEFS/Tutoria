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
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { inscricaoService, type AlunoTurmaResponse } from '../../alunos/services/inscricaoService';
import { turmaService, type TurmaResponseDTO } from '../services/turmaService';
import './SalaGeralPage.css';

const ABAS = [
  { rotulo: 'Geral', caminho: '' },
  { rotulo: 'Problemas', caminho: '/problemas' },
  { rotulo: 'Sessões', caminho: '/sessoes' },
  { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
  { rotulo: 'Turma', caminho: '/turma' },
];

const TAMANHO_PAGINA = 100;

async function listarTodosAlunos(turmaId: string): Promise<AlunoTurmaResponse[]> {
  const primeiraPagina = await inscricaoService.listarAlunosDaTurma(turmaId, 0, TAMANHO_PAGINA);
  const alunos = [...primeiraPagina.content];

  for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina += 1) {
    const resultado = await inscricaoService.listarAlunosDaTurma(turmaId, pagina, TAMANHO_PAGINA);
    alunos.push(...resultado.content);
  }

  return alunos;
}

export default function TurmaAlunosPage() {
  const { turmaId, alunoId } = useParams<{ turmaId: string; alunoId?: string }>();
  const navigate = useNavigate();
  const [turma, setTurma] = useState<TurmaResponseDTO | null>(null);
  const [alunos, setAlunos] = useState<AlunoTurmaResponse[]>([]);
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
      return;
    }

    let ativo = true;
    setCarregando(true);
    setErro('');

    Promise.all([turmaService.buscarPorId(turmaId), listarTodosAlunos(turmaId)])
      .then(([dadosTurma, listaAlunos]) => {
        if (!ativo) return;
        setTurma(dadosTurma);
        setAlunos(listaAlunos);
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        setErro(error instanceof Error ? error.message : 'Não foi possível carregar os alunos da turma.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [turmaId]);

  const alunoSelecionado = alunoId ? alunos.find((aluno) => aluno.id === alunoId) : undefined;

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
                      </Stack>

                      <Box
                        sx={{
                          p: 2.5,
                          borderRadius: 2,
                          bgcolor: '#F8FAFC',
                          border: '1px dashed',
                          borderColor: 'divider',
                        }}
                      >
                        <Typography variant="subtitle1" fontWeight={700} mb={0.5}>
                          Desempenho por problema
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Aqui serão exibidas as notas e os detalhes da avaliação por problema quando
                          essa funcionalidade estiver disponível.
                        </Typography>
                      </Box>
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

                          <Box
                            sx={{
                              mt: 1.5,
                              pt: 1.25,
                              borderTop: '1px solid',
                              borderColor: 'divider',
                              display: 'flex',
                              justifyContent: 'flex-end',
                            }}
                          >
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
