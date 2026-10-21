import React, { useEffect, useState } from "react";
import {
    Alert, Box, Button, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText,
    Stack, CircularProgress, Switch, FormControlLabel, Select, MenuItem
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useParams, NavLink } from "react-router-dom";
import CustomInput from "../../../shared/components/CustomInput";
import { SessaoCard } from "../components/SessaoCard";
import { ProblemaDropdown, type ProblemaOption } from "../components/ProblemaDropdown";
import {
    type Sessao, criarSessao, arquivarSessao,
    atualizarSessao, listarSessoesPorTurma
} from "../services/sessaoService";
import { buscarProblemasPorTurma } from "../services/problemaService";
import { turmaService } from "../services/turmaService";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
    { rotulo: 'Turma', caminho: '/turma' },
];

export default function SessoesPage() {
    //const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const base = `/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [autoavaliacaoTurma, setAutoAvaliacaoTurma] = useState<boolean>(false);
    const [avaliacaoParesTurma, setAvaliacaoParesTurma] = useState<boolean>(false);
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [problemas, setProblemas] = useState<ProblemaOption[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [filtroProblema, setFiltroProblema] = useState("");

    const [sessaoCriacao, setSessaoCriacao] = useState(false);
    const [sessaoEdicao, setSessaoEdicao] = useState<Sessao | null>(null);
    const [sessaoArquivamento, setSessaoArquivamento] = useState<Sessao | null>(null);

    const [data, setData] = useState("");
    const [problemaId, setProblemaId] = useState("");
    const [autoavaliacao, setAutoavaliacao] = useState<boolean>(false);
    const [avaliacaoPares, setAvaliacaoPares] = useState<boolean>(false);
    const [salvando, setSalvando] = useState(false);
    const [arquivando, setArquivando] = useState(false);
    const [sucesso, setSucesso] = useState("");
    const [erroFormulario, setErroFormulario] = useState<string | null>(null);

    const carregarDados = async () => {
        if (!turmaId) {
            setErro("Turma não informada.");
            setCarregando(false);
            return;
        }
        try {
            const [pagina, dadosProblemas, turmaData] = await Promise.all([
                listarSessoesPorTurma(turmaId),
                buscarProblemasPorTurma(turmaId),
                turmaService.buscarPorId(turmaId)
            ]);

            setSessoes(pagina.content);
            setNomeTurma(turmaData.nome);
            setAutoAvaliacaoTurma(turmaData.autoavaliacao);
            setAvaliacaoParesTurma(turmaData.avaliacaoPares);
            setProblemas(dadosProblemas.map(p => ({
                id: p.id,
                titulo: p.titulo
            })));
        } catch (e) {
            setErro(e instanceof Error ? e.message : "Erro ao carregar as sessões.");
        } finally {
            setCarregando(false);
        }
    };

    useEffect(() => { void carregarDados(); }, [turmaId]);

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
        } catch (e) {
            setErroFormulario(e instanceof Error ? e.message : "Erro ao salvar a sessão.");
        } finally {
            setSalvando(false);
        }
    };

    const confirmarArquivamento = async () => {
        if (!sessaoArquivamento) return;
        setArquivando(true);
        try {
            await arquivarSessao(sessaoArquivamento.id);
            setSessoes(atual => atual.filter(s => s.id !== sessaoArquivamento.id));
            setSessaoArquivamento(null);
            setSucesso("Sessão arquivada com sucesso.");
        } catch (e) {
            setErro(e instanceof Error ? e.message : "Erro ao arquivar a sessão.");
        } finally {
            setArquivando(false);
        }
    };

    const sessoesOrdenadas = sessoes
        .filter(s => !filtroProblema || s.problemaId === filtroProblema)
        .sort((a, b) => a.dataPlanejada.localeCompare(b.dataPlanejada));

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <div className="titulo-linha">
                    <h1 className="titulo-linha__nome">{nomeTurma || "Carregando..."}</h1>
                    <nav className="abas" aria-label="Seções da turma">
                        {ABAS.map((aba) => (
                            <NavLink
                                key={aba.rotulo}
                                to={`${base}${aba.caminho}`}
                                end
                                className={aba.caminho === '/sessoes' ? 'aba aba--ativa' : 'aba'}
                            >
                                {aba.rotulo}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <Stack sx={{ maxWidth: { xs: "450px", md: "900px" }, margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

                    {erro && <Alert severity="error" sx={{ width: "100%", mb: 2 }} onClose={() => setErro(null)}>{erro}</Alert>}

                    <Button fullWidth variant="contained" sx={{ backgroundColor: "#056AB5", borderRadius: "15px", height: "42px", mb: 3, textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: "14px" }} startIcon={<AddIcon />} onClick={abrirCriacao}>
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
                        onChange={e => setFiltroProblema(e.target.value)}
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
                        <Box sx={{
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
                                    titulo={`Sessão ${String(index + 1).padStart(2, "0")}`}
                                    nomeProblema={problemas.find(p => p.id === sessao.problemaId)?.titulo ?? "Problema"}
                                    onEdit={abrirEdicao}
                                    onDelete={setSessaoArquivamento}
                                />
                            ))}
                        </Box>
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

                            <Stack sx={{ mb: 1 }}>
                                <FormControlLabel control={<Switch checked={autoavaliacao} onChange={e => setAutoavaliacao(e.target.checked)} />} label="Autoavaliação" />
                                <FormControlLabel control={<Switch checked={avaliacaoPares} onChange={e => setAvaliacaoPares(e.target.checked)} />} label="Avaliação em pares" />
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
                </Stack>
            </div>
        </div>
    );
}