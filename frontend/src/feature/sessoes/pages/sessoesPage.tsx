import React, { useState, useEffect } from "react";
import {
    Alert, Box, Button, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText,
    Stack, CircularProgress, FormControlLabel, Select, MenuItem, Avatar, Chip, Paper
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useNavigate, useParams } from "react-router-dom";
import CustomInput from "../../../shared/components/CustomInput";
import { SessaoCard } from '../../../shared/components/SessaoCard';
import { ProblemaDropdown } from "../components/ProblemaDropdown";

import type { Sessao } from "../../../shared/services/sessaoService";

// Hooks do TanStack Query
import { useBuscarTurmaPorId } from "../../../shared/hooks/query/useBuscarTurmaPorId";
import { useBuscarConfiguracaoAvaliacao } from "../../../shared/hooks/query/useBuscarConfiguracaoAvaliacao";
import { useBuscarProblemasDaTurma } from "../../../shared/hooks/query/useBuscarProblemasDaTurma";
import { useBuscarSessoesDaTurma } from "../../../shared/hooks/query/useBuscarSessoesDaTurma";
import { useBuscarSessoesDoProblema } from "../../../shared/hooks/query/useBuscarSessoesDoProblema";
import { useBuscarChamada } from "../../../shared/hooks/query/useBuscarChamada";
import { useBuscarAvaliacaoAluno } from "../../../shared/hooks/query/useBuscarAvaliacaoAluno";

import { useCriarSessao } from "../../../shared/hooks/create/useCriarSessao";
import { useAtualizarSessao } from "../../../shared/hooks/update/useAtualizarSessao";
import { useArquivarSessao } from "../../../shared/hooks/delete/useArquivarSessao";

import '../../turmas/pages/SalaGeralPage.css';
import { TurmaNavegacao } from "../../turmas/components/TurmaNavegacao";
import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { FeedbackSnackbar } from '../../../shared/components/FeedbackSnackbar';
import { rolarParaInicio } from '../../../shared/utils/ui';
import PaginationComponent from '../../../shared/components/PaginationComponent';
import { obterNotaDaSessao } from "../../../shared/services/sessaoService";

export default function SessoesPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const currentTurmaId = turmaId || '';

    const [paginaAtual, setPaginaAtual] = useState<number>(0);
    const [tamanhoPagina] = useState<number>(8);
    const [filtroProblema, setFiltroProblema] = useState("");

    // Consultas com TanStack Query
    const { data: turma } = useBuscarTurmaPorId(currentTurmaId);
    const { data: criteriosDetalhes = [] } = useBuscarConfiguracaoAvaliacao(currentTurmaId);
    const { data: problemas = [], isLoading: carregandoProblemas } = useBuscarProblemasDaTurma(currentTurmaId);

    const { data: paginaSessoesTurma, isLoading: carregandoSessoesTurma } = useBuscarSessoesDaTurma(currentTurmaId, paginaAtual, tamanhoPagina, undefined, !filtroProblema);
    const { data: paginaSessoesProblema, isLoading: carregandoSessoesProblema } = useBuscarSessoesDoProblema(filtroProblema, paginaAtual, tamanhoPagina, Boolean(filtroProblema));

    const paginaAtiva = filtroProblema ? paginaSessoesProblema : paginaSessoesTurma;
    const sessoes = paginaAtiva?.content || [];
    const totalPaginas = paginaAtiva?.totalPages || 0;
    const carregando = carregandoSessoesTurma || carregandoSessoesProblema || carregandoProblemas;

    const criarSessaoMutation = useCriarSessao();
    const atualizarSessaoMutation = useAtualizarSessao();
    const arquivarSessaoMutation = useArquivarSessao();

    const [sessaoCriacao, setSessaoCriacao] = useState(false);
    const [sessaoEdicao, setSessaoEdicao] = useState<Sessao | null>(null);
    const [sessaoArquivamento, setSessaoArquivamento] = useState<Sessao | null>(null);
    const [sessaoDetalhes, setSessaoDetalhes] = useState<Sessao | null>(null);

    const sessaoIdDetalhe = sessaoDetalhes?.id || '';
    const { data: chamadaDetalhes, isLoading: carregandoChamada, error: erroChamada } = useBuscarChamada(sessaoIdDetalhe, Boolean(sessaoIdDetalhe));

    const [notaSessao, setNotaSessao] = useState<number | null>(null);

    const [data, setData] = useState("");
    const [problemaId, setProblemaId] = useState("");
    const [autoavaliacao, setAutoavaliacao] = useState<boolean>(false);
    const [avaliacaoPares, setAvaliacaoPares] = useState<boolean>(false);
    const [salvando, setSalvando] = useState(false);
    const [arquivando, setArquivando] = useState(false);
    const [sucesso, setSucesso] = useState("");
    const [erroFormulario, setErroFormulario] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    interface AvaliacaoParticipanteProps {
        sessaoId: string;
        alunoId: string;
        criteriosDetalhes: typeof criteriosDetalhes;
    }

    function AvaliacaoParticipante({
        sessaoId,
        alunoId,
        criteriosDetalhes
    }: AvaliacaoParticipanteProps) {
        const {
            data: avaliacao,
            isLoading,
            isError
        } = useBuscarAvaliacaoAluno(sessaoId, alunoId);

        if (isLoading) {
            return (
                <Typography variant="body2" color="text.secondary">
                    Carregando avaliação...
                </Typography>
            );
        }

        if (isError) {
            return (
                <Typography variant="body2" color="error">
                    Erro ao carregar avaliação.
                </Typography>
            );
        }

        if (!avaliacao?.itens.length) {
            return (
                <Typography variant="body2" color="text.secondary">
                    Avaliação ainda não registrada.
                </Typography>
            );
        }

        return (
            <Stack spacing={1.25} sx={{ mb: 1 }}>
                <Stack spacing={0.5}>
                    {avaliacao.itens.map(item => (
                        <Typography variant="body2" key={item.criterioModeloId}>
                            {criteriosDetalhes.find(
                                c => c.criterioModeloId === item.criterioModeloId
                            )?.nome ?? "Critério"}:
                            {" "}nível {item.nivelOrdem} ({item.percentual}%) —{" "}
                            {item.valorCalculado.toLocaleString("pt-BR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            })}
                        </Typography>
                    ))}
                </Stack>

                {avaliacao.papelNome && (
                    <Paper
                        variant="outlined"
                        sx={{ p: 1.5, borderRadius: 2, borderColor: 'divider', bgcolor: 'background.paper' }}
                    >
                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            justifyContent="space-between"
                            alignItems={{ xs: 'flex-start', sm: 'center' }}
                            spacing={1}
                        >
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                                Avaliação do papel · {avaliacao.papelNome}
                            </Typography>
                            {avaliacao.nivelAvaliacaoPapel != null && (
                                <Chip
                                    size="small"
                                    color="primary"
                                    variant="outlined"
                                    label={`Nível ${avaliacao.nivelAvaliacaoPapel} · ${avaliacao.percentualAvaliacaoPapel ?? 0}%`}
                                />
                            )}
                        </Stack>
                        {avaliacao.descricaoAvaliacaoPapel ? (
                            <Typography variant="body2" sx={{ mt: 1 }}>
                                {avaliacao.descricaoAvaliacaoPapel}
                            </Typography>
                        ) : (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                Avaliação do papel ainda não registrada.
                            </Typography>
                        )}
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.25, sm: 2 }} sx={{ mt: 1 }}>
                            <Typography variant="body2">
                                <strong>Bônus:</strong> +{formatarNota(avaliacao.bonusPapel)} de {formatarNota(avaliacao.bonusPapelMaximo)}
                            </Typography>
                            <Typography variant="body2">
                                <strong>Nota do tutor com papel:</strong> {formatarNota(avaliacao.notaComPapel)} / 10
                            </Typography>
                        </Stack>
                    </Paper>
                )}
            </Stack>
        );
    }

    useEffect(() => {
        if (!sessaoIdDetalhe || !chamadaDetalhes) return;

        let ativo = true;

        setNotaSessao(null);

        obterNotaDaSessao(sessaoIdDetalhe)
            .then(resp => {
                if (ativo) {
                    setNotaSessao(resp.nota);
                }
            })
            .catch(() => {
                if (ativo) {
                    setFeedback("Erro ao carregar a nota geral da sessão.");
                }
            });

        return () => {
            ativo = false;
        };
    }, [sessaoIdDetalhe, chamadaDetalhes]);

    const abrirCriacao = () => {
        setSessaoEdicao(null);
        setData("");
        setProblemaId("");
        setAutoavaliacao(turma?.autoavaliacao ?? false);
        setAvaliacaoPares(turma?.avaliacaoPares ?? false);
        setErroFormulario(null);
        setSessaoCriacao(true);
    };

    const abrirEdicao = (sessao: Sessao) => {
        if (sessao.status !== "PLANEJADA") return;
        setSessaoEdicao(sessao);
        setData(sessao.dataPlanejada.slice(0, 10));
        setProblemaId(sessao.problemaId);
        setAutoavaliacao(sessao.autoavaliacao);
        setAvaliacaoPares(sessao.avaliacaoPares);
        setErroFormulario(null);
    };

    const fecharFormulario = () => {
        if (salvando) return;
        setSessaoCriacao(false);
        setSessaoEdicao(null);
        setErroFormulario(null);
    };

    const salvarSessao = async () => {
        if (!problemaId || !data) {
            setErroFormulario("Selecione o problema e a data planejada.");
            return;
        }
        const problemaSelecionado = problemas.find(p => p.id === problemaId);
        if (problemaSelecionado) {
            if (data < problemaSelecionado.dataInicio || data > problemaSelecionado.dataFim) {
                setErroFormulario(`A data planejada deve estar dentro do período do problema.`);
                return;
            }
        }

        setSalvando(true);
        setErroFormulario(null);
        try {
            const dados = {
                problema: problemaId,
                dataPlanejada: data,
                status: sessaoEdicao?.status ?? "PLANEJADA",
                autoavaliacao,
                avaliacaoPares
            };
            if (sessaoEdicao) {
                await atualizarSessaoMutation.mutateAsync({ ...dados, sessao: sessaoEdicao.id });
            } else {
                await criarSessaoMutation.mutateAsync(dados);
            }
            fecharFormulario();
            rolarParaInicio();
        } catch (e) {
            const mensagem = e instanceof Error ? e.message : "Erro ao salvar a sessão.";
            setErroFormulario(mensagem);
            setFeedback(mensagem);
        } finally {
            setSalvando(false);
        }
    };

    const confirmarArquivamento = async () => {
        if (!sessaoArquivamento) return;
        setArquivando(true);
        try {
            await arquivarSessaoMutation.mutateAsync(sessaoArquivamento.id);
            setSessaoArquivamento(null);
            if (paginaAtual > 0 && sessoes.length === 1) {
                setPaginaAtual(pagina => pagina - 1);
            }
            setSucesso("Sessão arquivada com sucesso.");
            rolarParaInicio();
        } catch (e) {
            const mensagem = e instanceof Error ? e.message : "Erro ao arquivar a sessão.";
            setFeedback(mensagem);
        } finally {
            setArquivando(false);
        }
    };

    const formatarNota = (nota: number | null | undefined) => nota == null
        ? "—"
        : nota.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return (
        <div className="sala">
            <div className="sala__conteudo">
                <TurmaNavegacao turmaId={currentTurmaId} />

                <Stack sx={{ width: "100%", maxWidth: "1100px", margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>
                    {sessoes.length > 0 && (
                        <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            sx={{
                                borderRadius: "15px",
                                height: "42px",
                                mb: 3,
                                textTransform: "none",
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 500,
                                fontSize: "14px",
                            }}
                            startIcon={<AddIcon />}
                            onClick={abrirCriacao}
                        >
                            Planejar Sessão
                        </Button>
                    )}

                    <Stack direction="row" sx={{ width: "100%", justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>

                    {problemas.length > 0 && (
                        <Select
                            fullWidth displayEmpty value={filtroProblema}
                            onChange={e => { setFiltroProblema(e.target.value); setPaginaAtual(0); }}
                            sx={{ mb: 3, height: "40px", borderRadius: "8px", fontFamily: "'Poppins', sans-serif", fontSize: "14px", color: "#3F4850", backgroundColor: "#fff" }}
                        >
                            <MenuItem value="">Todos os problemas</MenuItem>
                            {problemas.map(p => <MenuItem key={p.id} value={p.id}>{p.titulo}</MenuItem>)}
                        </Select>
                    )}

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : sessoes.length === 0 ? (
                        <Paper
                            variant="outlined"
                            sx={{ width: '100%', my: 2, p: { xs: 3, sm: 4 }, borderRadius: 3, textAlign: 'center' }}
                        >
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {problemas.length === 0 ? 'Nenhum problema cadastrado' : 'Nenhuma sessão encontrada'}
                            </Typography>
                            <Typography color="text.secondary" sx={{ mt: 0.75, mb: 2 }}>
                                {problemas.length === 0
                                    ? 'Cadastre um problema antes de planejar a primeira sessão.'
                                    : filtroProblema
                                        ? 'Este problema ainda não tem sessões. Planeje a primeira para começar.'
                                        : 'Planeje a primeira sessão para iniciar as atividades da turma.'}
                            </Typography>
                            <Button
                                variant="contained"
                                startIcon={<AddIcon />}
                                onClick={() => problemas.length === 0
                                    ? navigate(`/turmas/${currentTurmaId}/problemas`)
                                    : abrirCriacao()}
                            >
                                {problemas.length === 0 ? 'Criar primeiro problema' : 'Planejar sessão'}
                            </Button>
                        </Paper>
                    ) : (
                        <>
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                                gap: 2,
                                width: "100%",
                                justifyItems: "center"
                            }}>
                                {sessoes.map((sessao, index) => (
                                    <SessaoCard
                                        key={sessao.id}
                                        sessao={sessao}
                                        titulo={`Sessão ${String(paginaAtual * tamanhoPagina + index + 1).padStart(2, "0")}`}
                                        nomeProblema={problemas.find(p => p.id === sessao.problemaId)?.titulo ?? "Problema"}
                                        onEdit={abrirEdicao}
                                        onDelete={setSessaoArquivamento}
                                        onDetails={() => setSessaoDetalhes(sessao)}
                                    />
                                ))}
                            </Box>
                            <PaginationComponent
                                paginaAtual={paginaAtual}
                                totalPaginas={totalPaginas}
                                onChange={setPaginaAtual}
                            />
                        </>
                    )}

                    <Dialog open={Boolean(sessaoArquivamento)} onClose={() => !arquivando && setSessaoArquivamento(null)} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>
                            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "flex-start", gap: 1.5 }}>
                                <DeleteIcon sx={{ color: "secondary.dark" }} />
                                Arquivar sessão
                            </Stack>
                        </DialogTitle>
                        <DialogContent>
                            <DialogContentText>Tem certeza de que deseja arquivar esta sessão? Ela deixará de aparecer na lista.</DialogContentText>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setSessaoArquivamento(null)} disabled={arquivando}>Cancelar</Button>
                            <Button onClick={confirmarArquivamento} variant="contained" disabled={arquivando} sx={{ backgroundColor: "secondary.dark" }}>
                                {arquivando ? "Arquivando..." : "Arquivar"}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog
                        open={Boolean(sessaoDetalhes)}
                        onClose={() => setSessaoDetalhes(null)}
                        fullWidth
                        maxWidth="md"
                    >
                        <DialogTitle sx={{ fontWeight: "bold" }}>
                            Detalhes da sessão
                        </DialogTitle>
                        <DialogContent dividers>
                            {carregandoChamada ? (
                                <Stack direction="row" justifyContent="center" alignItems="center" spacing={2} sx={{ py: 5 }}>
                                    <CircularProgress size={26} />
                                    <Typography>Carregando participantes e notas...</Typography>
                                </Stack>
                            ) : erroChamada ? (
                                <Alert severity="error">Erro ao carregar chamada da sessão.</Alert>
                            ) : chamadaDetalhes ? (
                                <Stack spacing={2}>
                                    <Paper
                                        component="section"
                                        aria-label="Média geral da sessão"
                                        variant="outlined"
                                        sx={{ p: 2, borderRadius: 2, bgcolor: '#EFF7FF', borderColor: '#C9E2F5' }}
                                    >
                                        <Typography sx={{ fontWeight: 700, color: '#0B1C30' }}>
                                            Média geral da sessão
                                        </Typography>
                                        <Typography sx={{ fontSize: 30, fontWeight: 800, color: 'primary.main', my: 0.5 }}>
                                            {formatarNota(notaSessao)}
                                            {notaSessao !== null && (
                                                <Box component="span" sx={{ fontSize: 16, fontWeight: 500 }}>
                                                    {" / 10"}
                                                </Box>
                                            )}
                                        </Typography>
                                    </Paper>
                                    {chamadaDetalhes.participacoes.map(participacao => {
                                        return (
                                            <Paper key={participacao.alunoId} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} alignItems={{ sm: "center" }}>
                                                    <Avatar src={participacao.fotoPerfilUrl ?? undefined} alt={participacao.nome}>
                                                        {participacao.nome.charAt(0)}
                                                    </Avatar>
                                                    <Typography sx={{ flexGrow: 1, fontWeight: 700, color: "#0B1C30" }}>
                                                        {participacao.nome}
                                                    </Typography>
                                                    <Chip
                                                        size="small"
                                                        label={participacao.presente ? "Presente" : "Ausente"}
                                                        color={participacao.presente ? "success" : "default"}
                                                    />
                                                </Stack>

                                                <Stack spacing={0.5} sx={{ mt: 1.5 }}>
                                                    <Typography variant="body2">
                                                        <strong>Papel:</strong> {participacao.papelNome ?? "Sem papel atribuído"}
                                                    </Typography>
                                                    <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                                                        <strong>Observações:</strong> {participacao.observacaoIndividual?.trim() || "Nenhuma observação registrada."}
                                                    </Typography>
                                                </Stack>

                                                {participacao.presente && (
                                                    <Box sx={{ mt: 1.5 }}>
                                                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                                                            Notas
                                                        </Typography>

                                                        {sessaoDetalhes && (
                                                            <AvaliacaoParticipante
                                                                sessaoId={sessaoDetalhes.id}
                                                                alunoId={participacao.alunoId}
                                                                criteriosDetalhes={criteriosDetalhes}
                                                            />
                                                        )}
                                                    </Box>
                                                )}
                                            </Paper>
                                        );
                                    })}
                                </Stack>
                            ) : null}
                        </DialogContent>
                        <DialogActions>
                            <Button
                                variant="contained"
                                onClick={() => {
                                    if (!sessaoDetalhes || !currentTurmaId) return;
                                    const sessaoId = sessaoDetalhes.id;
                                    setSessaoDetalhes(null);
                                    navigate(`/turmas/${currentTurmaId}/sessoes/${sessaoId}/chamada`);
                                }}
                            >
                                Editar chamada
                            </Button>
                            <Button onClick={() => setSessaoDetalhes(null)}>Fechar</Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog open={Boolean(sessaoCriacao || sessaoEdicao)} onClose={fecharFormulario} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>
                            {sessaoEdicao ? "Editar sessão" : "Planejar sessão"}
                        </DialogTitle>
                        <DialogContent>
                            {erroFormulario && <Alert severity="error" sx={{ mb: 2 }}>{erroFormulario}</Alert>}

                            <Stack direction="column" sx={{ mb: 2, mt: 1 }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Problema:</Typography>
                                <ProblemaDropdown
                                    problemas={problemas}
                                    value={problemaId}
                                    onChange={setProblemaId}
                                />
                            </Stack>

                            {(!sessaoEdicao || sessaoEdicao.status === "PLANEJADA") && (
                                <Stack direction="column" sx={{ mb: 2 }}>
                                    <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Data planejada:</Typography>
                                    <CustomInput
                                        type="date"
                                        value={data}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setData(e.target.value)}
                                    />
                                </Stack>
                            )}

                            <Stack spacing={1.5} sx={{ mb: 1 }}>
                                <FormControlLabel
                                    sx={{ gap: 1 }}
                                    control={<SwitchComponent checked={autoavaliacao} onChange={e => setAutoavaliacao(e.target.checked)} />}
                                    label="Autoavaliação"
                                />
                                <FormControlLabel
                                    sx={{ gap: 1 }}
                                    control={<SwitchComponent checked={avaliacaoPares} onChange={e => setAvaliacaoPares(e.target.checked)} />}
                                    label="Avaliação em pares"
                                />
                            </Stack>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={fecharFormulario} disabled={salvando}>Cancelar</Button>
                            <Button onClick={salvarSessao} color="primary" variant="contained" disabled={salvando}>
                                {salvando ? "Salvando..." : "Salvar"}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog open={Boolean(sucesso)} onClose={() => setSucesso("")} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>Sucesso</DialogTitle>
                        <DialogContent><DialogContentText>{sucesso}</DialogContentText></DialogContent>
                        <DialogActions><Button onClick={() => setSucesso("")}>OK</Button></DialogActions>
                    </Dialog>
                    <FeedbackSnackbar message={feedback} onClose={() => setFeedback(null)} />
                </Stack>
            </div>
        </div>
    );
}