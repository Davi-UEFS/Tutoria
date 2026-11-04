import React, { useEffect, useState } from "react";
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
import {
    type Sessao, criarSessao, arquivarSessao,
    atualizarSessao, listarSessoesPorTurma, listarSessoesPorProblema,
    obterNotaDaSessao
} from "../../../shared/services/sessaoService";
import { buscarProblemasPorTurma, type Problema } from "../../../shared/services/problemasService";
import { turmaService } from "../../../shared/services/turmaService";
import { chamadaService, type ChamadaResponse } from "../../../shared/services/chamadaService";
import { avaliacaoService, type AvaliacaoAlunoResponse } from "../../../shared/services/avaliacaoService";
import type { CriterioConfigurado } from "../../../shared/services/turmaService";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas
import { TurmaNavegacao } from '../../turmas/components/TurmaNavegacao';
import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { FeedbackSnackbar } from '../../../shared/components/FeedbackSnackbar';
import { rolarParaInicio } from '../../../shared/utils/ui';
import PaginationComponent from '../../../shared/components/PaginationComponent';

export default function SessoesPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [autoavaliacaoTurma, setAutoAvaliacaoTurma] = useState<boolean>(false);
    const [avaliacaoParesTurma, setAvaliacaoParesTurma] = useState<boolean>(false);
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [filtroProblema, setFiltroProblema] = useState("");

    const [sessaoCriacao, setSessaoCriacao] = useState(false);
    const [sessaoEdicao, setSessaoEdicao] = useState<Sessao | null>(null);
    const [sessaoArquivamento, setSessaoArquivamento] = useState<Sessao | null>(null);
    const [sessaoDetalhes, setSessaoDetalhes] = useState<Sessao | null>(null);
    const [chamadaDetalhes, setChamadaDetalhes] = useState<ChamadaResponse | null>(null);
    const [avaliacoesDetalhes, setAvaliacoesDetalhes] = useState<Record<string, AvaliacaoAlunoResponse>>({});
    const [criteriosDetalhes, setCriteriosDetalhes] = useState<CriterioConfigurado[]>([]);
    const [carregandoDetalhes, setCarregandoDetalhes] = useState(false);
    const [erroDetalhes, setErroDetalhes] = useState<string | null>(null);

    const [data, setData] = useState("");
    const [problemaId, setProblemaId] = useState("");
    const [autoavaliacao, setAutoavaliacao] = useState<boolean>(false);
    const [avaliacaoPares, setAvaliacaoPares] = useState<boolean>(false);
    const [salvando, setSalvando] = useState(false);
    const [arquivando, setArquivando] = useState(false);
    const [sucesso, setSucesso] = useState("");
    const [erroFormulario, setErroFormulario] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const [paginaAtual, setPaginaAtual] = useState<number>(0);
    const [tamanhoPagina] = useState<number>(8);
    const [totalPaginas, setTotalPaginas] = useState<number>(0);
    const [notaSessao, setNotaSessao] = useState<number | null>(null);

    const carregarDados = async () => {
        if (!turmaId) {
            setFeedback("Turma não informada.");
            setCarregando(false);
            return;
        }
        try {

            setCarregando(true);

            const promessaSessoes = filtroProblema
                ? listarSessoesPorProblema(
                    filtroProblema,
                    paginaAtual,
                    tamanhoPagina
                )
                : listarSessoesPorTurma(
                    turmaId,
                    paginaAtual,
                    tamanhoPagina
                );

            const [pagina, dadosProblemas, turmaData] = await Promise.all([
                promessaSessoes,
                buscarProblemasPorTurma(turmaId),
                turmaService.buscarPorId(turmaId)
            ]);

            setSessoes(pagina.content);
            setTotalPaginas(pagina.totalPages);

            setNomeTurma(turmaData.nome);
            setAutoAvaliacaoTurma(turmaData.autoavaliacao);
            setAvaliacaoParesTurma(turmaData.avaliacaoPares);
            setProblemas(dadosProblemas);
        } catch (e) {
            const mensagem = e instanceof Error ? e.message : "Erro ao carregar as sessões.";
            setFeedback(mensagem);
        } finally {
            setCarregando(false);
        }
    };

    useEffect(() => { void carregarDados(); }, [turmaId, paginaAtual, tamanhoPagina, filtroProblema]);

    useEffect(() => {
        const sessaoId = sessaoDetalhes?.id;
        if (!sessaoId || !turmaId) return;

        let ativo = true;
        setNotaSessao(null);
        setCarregandoDetalhes(true);
        setErroDetalhes(null);
        setChamadaDetalhes(null);
        setAvaliacoesDetalhes({});
        setCriteriosDetalhes([]);

        Promise.all([
            chamadaService.obterChamada(sessaoId),
            avaliacaoService.buscarCriteriosDaTurma(turmaId),
            obterNotaDaSessao(sessaoId),
        ])
            .then(async ([chamada, criterios, nota]) => {
                if (chamada.turmaId !== turmaId) {
                    throw new Error("A sessão não pertence à turma selecionada.");
                }

                const avaliacoes = await Promise.all(
                    chamada.participacoes
                        .filter(participacao => participacao.presente)
                        .map(async participacao => ({
                            alunoId: participacao.alunoId,
                            avaliacao: await avaliacaoService.obterAvaliacao(sessaoId, participacao.alunoId),
                        }))
                );

                if (!ativo) return;
                setChamadaDetalhes(chamada);
                setCriteriosDetalhes(criterios);
                setNotaSessao(nota.nota);

                setAvaliacoesDetalhes(Object.fromEntries(
                    avaliacoes.map(({ alunoId, avaliacao }) => [alunoId, avaliacao])
                ));
            })
            .catch(error => {
                if (ativo) {
                    setErroDetalhes(error instanceof Error
                        ? error.message
                        : "Não foi possível carregar os detalhes da sessão.");
                }
            })
            .finally(() => {
                if (ativo) setCarregandoDetalhes(false);
            });

        return () => {
            ativo = false;
        };
    }, [sessaoDetalhes?.id, turmaId]);

    const abrirCriacao = () => {
        setSessaoEdicao(null);
        setData("");
        setProblemaId("");
        setAutoavaliacao(autoavaliacaoTurma);
        setAvaliacaoPares(avaliacaoParesTurma);
        setErroFormulario(null);
        setSessaoCriacao(true);
    };

    const abrirEdicao = (sessao: Sessao) => {
        if (sessao.status !== "PLANEJADA" && sessao.status !== "EM_ANDAMENTO") return;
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
            const prob = problemaSelecionado;
            if (data < prob.dataInicio || data > prob.dataFim) {
                setErroFormulario(`A data planejada deve estar dentro do período do problema (entre ${prob.dataInicio.split('-').reverse().join('/')} e ${prob.dataFim.split('-').reverse().join('/')}).`);
                return;
            }
        } else {
            setErroFormulario("O problema não pôde ser encontrado.");
        }
        setSalvando(true);
        setErroFormulario(null);
        try {
            const dados = {
                problema: problemaId, dataPlanejada: data,
                status: sessaoEdicao?.status ?? "PLANEJADA",
                autoavaliacao, avaliacaoPares
            };
            if (sessaoEdicao) {
                await atualizarSessao({ ...dados, sessao: sessaoEdicao.id });
            } else {
                await criarSessao(dados);
            }
            fecharFormulario();
            await carregarDados();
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
            await arquivarSessao(sessaoArquivamento.id);

            setSessaoArquivamento(null);

            await carregarDados();

            if (paginaAtual > 0 && sessoes.length === 1) {
                setPaginaAtual(pagina => pagina - 1);
            } else {
                await carregarDados();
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

    const sessoesOrdenadas = sessoes;

    const formatarNota = (nota: number | null | undefined) => nota == null
        ? "—"
        : nota.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <TurmaNavegacao turmaId={turmaId} nomeTurma={nomeTurma} />

                <Stack sx={{ width: "100%", maxWidth: "1100px", margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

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

                    <Stack direction="row" sx={{ width: "100%", justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>

                    <Select
                        fullWidth displayEmpty value={filtroProblema}
                        onChange={e => { setFiltroProblema(e.target.value); setPaginaAtual(0); }}
                        sx={{ mb: 3, height: "40px", borderRadius: "8px", fontFamily: "'Poppins', sans-serif", fontSize: "14px", color: "#3F4850", backgroundColor: "#fff" }}
                    >
                        <MenuItem value="">Todos os problemas</MenuItem>
                        {problemas.map(p => <MenuItem key={p.id} value={p.id}>{p.titulo}</MenuItem>)}
                    </Select>

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : sessoesOrdenadas.length === 0 ? (
                        <Typography sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%", fontFamily: "'Poppins', sans-serif" }}>
                            Nenhuma sessão encontrada.
                        </Typography>
                    ) : (
                        <><Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                            gap: 2,
                            width: "100%",
                            justifyItems: "center"
                        }}>
                            {sessoesOrdenadas.map((sessao, index) => (
                                <SessaoCard
                                    key={sessao.id}
                                    sessao={sessao}
                                    titulo={`Sessão ${String(
                                        paginaAtual * tamanhoPagina + index + 1
                                    ).padStart(2, "0")}`}
                                    nomeProblema={problemas.find(p => p.id === sessao.problemaId)?.titulo ?? "Problema"}
                                    onEdit={abrirEdicao}
                                    onDelete={setSessaoArquivamento}
                                    onDetails={() => setSessaoDetalhes(sessao)} />
                            ))}
                        </Box>
                            <PaginationComponent
                                paginaAtual={paginaAtual}
                                totalPaginas={totalPaginas}
                                onChange={setPaginaAtual} /></>
                    )}



                    <Dialog open={Boolean(sessaoArquivamento)} onClose={() => !arquivando && setSessaoArquivamento(null)} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>
                            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "left", gap: "10px" }}>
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
                            Detalhes da {sessaoDetalhes
                                ? `Sessão ${String(sessoesOrdenadas.findIndex(s => s.id === sessaoDetalhes.id) + 1).padStart(2, "0")}`
                                : "sessão"}
                        </DialogTitle>
                        <DialogContent dividers>
                            {carregandoDetalhes ? (
                                <Stack direction="row" justifyContent="center" alignItems="center" spacing={2} sx={{ py: 5 }}>
                                    <CircularProgress size={26} />
                                    <Typography>Carregando participantes e notas...</Typography>
                                </Stack>
                            ) : erroDetalhes ? (
                                <Alert severity="error">{erroDetalhes}</Alert>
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
                                        <Typography variant="body2" color="text.secondary">
                                            {notaSessao !== null
                                                ? "Nota calculada pelo sistema."
                                                : "Ainda não há nota calculada para esta sessão."}
                                        </Typography>
                                    </Paper>
                                    {chamadaDetalhes.participacoes.map(participacao => {
                                        const avaliacao = avaliacoesDetalhes[participacao.alunoId];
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
                                                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>Notas</Typography>
                                                        {avaliacao?.itens.length ? (
                                                            <>
                                                                <Stack spacing={0.5} sx={{ mb: 1 }}>
                                                                    {avaliacao.itens.map(item => (
                                                                        <Typography variant="body2" key={item.criterioModeloId}>
                                                                            {criteriosDetalhes.find(c => c.criterioModeloId === item.criterioModeloId)?.nome ?? "Critério"}:
                                                                            {" "}nível {item.nivelOrdem} ({item.percentual}%) — {formatarNota(item.valorCalculado)}
                                                                        </Typography>
                                                                    ))}
                                                                </Stack>
                                                                <Typography variant="body2">
                                                                    <strong>Nota das rubricas:</strong> {formatarNota(avaliacao.notaTutorSessao)}
                                                                </Typography>
                                                                <Typography variant="body2">
                                                                    <strong>Nota fixa do papel:</strong> {formatarNota(avaliacao.notaFixaPapel)}
                                                                </Typography>
                                                                <Typography variant="body2">
                                                                    <strong>Nota final com papel:</strong> {formatarNota(avaliacao.notaComPapel)}
                                                                </Typography>
                                                            </>
                                                        ) : (
                                                            <Typography variant="body2" color="text.secondary">
                                                                Avaliação ainda não registrada.
                                                            </Typography>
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
                                    if (!sessaoDetalhes || !turmaId) return;
                                    const sessaoId = sessaoDetalhes.id;
                                    setSessaoDetalhes(null);
                                    navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/chamada`);
                                }}
                            >
                                Editar chamada
                            </Button>
                            <Button onClick={() => setSessaoDetalhes(null)}>Fechar</Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog open={Boolean(sessaoCriacao || sessaoEdicao)} onClose={fecharFormulario} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>
                            {sessaoEdicao
                                ? (sessaoEdicao.status === "EM_ANDAMENTO" ? "Editar sessão em andamento" : "Editar sessão planejada")
                                : "Planejar sessão"
                            }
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

                            {/* Só exibe o campo de alterar a data se estiver a criar uma nova sessão ou a editar uma PLANEJADA */}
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
                        <DialogActions sx={{ px: 3, pb: 2 }}>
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
