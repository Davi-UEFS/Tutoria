import { useState, useEffect } from "react";
// O Header antigo foi removido
import { Alert, Box, Button, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText, Stack, CircularProgress } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate, useParams, Link } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { ProblemaCard } from "../components/ProblemaCard";
import { type Problema, excluirProblema, buscarProblemasPorTurma, criarProblema, atualizarProblema } from "../services/problemasService";
import { turmaService } from "../services/turmaService";
import CustomInput from "../../../shared/components/CustomInput";
import { Delete } from "@mui/icons-material";
import { listarSessoesPorProblema, type Sessao } from "../services/sessaoService";
import '../../turmas/pages/SalaGeralPage.css'; // Importando estilos das abas

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
    { rotulo: 'Turma', caminho: '/turma' },
];

export default function ProblemasPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const currentTurmaId = turmaId;
    const base = `/turmas/${turmaId}`;

    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [carregando, setCarregando] = useState<boolean>(true);

    const [problemaExclusao, setProblemaExclusao] = useState<Problema | null>(null);
    const [excluindo, setExcluindo] = useState<boolean>(false);
    const [erroExclusao, setErroExclusao] = useState<string | null>(null);
    const [excluidoSucesso, setExcluidoSucesso] = useState<boolean>(false);

    const [problemaCriacao, setProblemaCriacao] = useState<boolean>(false);
    const [dataInicio, setDataInicio] = useState<string>('');
    const [dataFim, setDataFim] = useState<string>('');
    const [erroCriacao, setErroCriacao] = useState<string | null>(null);
    const [criando, setCriando] = useState<boolean>(false);
    const [titulo, setTitulo] = useState<string>('');

    const [problemaEdicao, setProblemaEdicao] = useState<Problema | null>(null);
    const [editando, setEditando] = useState<boolean>(false);
    const [erroEdicao, setErroEdicao] = useState<string | null>(null);

    const [nomeTurma, setNomeTurma] = useState<string>('');

    const [contagemSessoes, setContagemSessoes] = useState<Record<string, { concluidas: number, totais: number }>>({});


    const handleCloseDialog = () => {
        if (!excluindo && !criando && !editando) {
            setProblemaExclusao(null);
            setErroExclusao(null);
            setDataFim('');
            setDataInicio('');
            setErroCriacao(null);
            setProblemaCriacao(false);
            setProblemaEdicao(null);
            setErroEdicao(null);
        }
    }

    const handleConfirmDelete = async () => {
        if (problemaExclusao) {
            try {
                setExcluindo(true);
                setErroExclusao(null);
                await excluirProblema(problemaExclusao.id);
                setProblemas(problemas.filter(p => p.id !== problemaExclusao.id));
                setExcluidoSucesso(true);
            } catch (err: any) {
                setErroExclusao(err.message || "Ocorreu um erro ao excluir.");
            } finally {
                setExcluindo(false);
                setProblemaExclusao(null);
            }
        }
    }

    const handleDeleteProblem = (id: string) => {
        const problema = problemas.find(p => p.id === id);
        if (problema) setProblemaExclusao(problema);
    }

    // Abre o modal de edição e preenche os dados
    const handleOpenEdit = (id: string) => {
        const problema = problemas.find(p => p.id === id);
        if (problema) {
            setProblemaEdicao(problema);
            setTitulo(problema.titulo);
            setDataInicio(problema.dataInicio);
            setDataFim(problema.dataFim);
            setErroEdicao(null);
        }
    }

    // Salva as alterações feitas no modal de edição
    const handleAtualizarProblema = async () => {
        if (!problemaEdicao) return;

        if (!dataInicio || !dataFim || !titulo) {
            setErroEdicao("Por favor, preencha todos os campos.");
            return;
        }

        if (new Date(dataInicio) > new Date(dataFim)) {
            setErroEdicao("A data de início não pode ser maior que a data de fim.");
            return;
        }

        setErroEdicao(null);
        setEditando(true);

        try {
            const formatacaoSeguraInicio = dataInicio.substring(0, 10);
            const formatacaoSeguraFim = dataFim.substring(0, 10);

            const problemaAtualizado = await atualizarProblema(problemaEdicao.id, {
                titulo,
                dataInicio: formatacaoSeguraInicio,
                dataFim: formatacaoSeguraFim
            });
            
            setProblemas(problemas.map(p => p.id === problemaEdicao.id ? problemaAtualizado : p));
            handleCloseDialog();
        } catch (error: any) {
            setErroEdicao(error.message || "Ocorreu um erro ao atualizar o problema.");
        } finally {
            setEditando(false);
        }
    }

    const handleCriarProblema = async () => {
        if (!currentTurmaId) {
            setErroCriacao("ID da turma não encontrado. Impossível criar o problema.");
            return;
        }

        if (!dataInicio || !dataFim || !titulo) {
            setErroCriacao("Por favor, preencha todos os campos.");
            return;
        }

        if (new Date(dataInicio) > new Date(dataFim)) {
            setErroCriacao("A data de início não pode ser maior que a data de fim.");
            return;
        }

        setErroCriacao(null);
        setCriando(true);

        try {
            const formatacaoSeguraInicio = dataInicio.substring(0, 10);
            const formatacaoSeguraFim = dataFim.substring(0, 10);

            const novoProblema = await criarProblema(currentTurmaId, {
                titulo,
                dataInicio: formatacaoSeguraInicio,
                dataFim: formatacaoSeguraFim
            });
            setProblemas([...problemas, novoProblema]);
            setProblemaCriacao(false);
            setDataInicio('');
            setDataFim('');
            setTitulo('');
        } catch (error: any) {
            setErroCriacao(error.message || "Ocorreu um erro ao criar o problema.");
        } finally {
            setCriando(false);
        }
    }

    const handleViewDetails = (id: string) => {
        // Agora navegando com o turmaId na URL
        navigate(`/turmas/${currentTurmaId}/problemas/${id}`);
    }

    useEffect(() => {
        const carregarDados = async () => {
            if (!currentTurmaId) {
                setCarregando(false);
                return;
            }
            try {
                const [dadosProblemas, dadosTurma] = await Promise.all([
                    buscarProblemasPorTurma(currentTurmaId),
                    turmaService.buscarPorId(currentTurmaId)
                ]);

                setProblemas(dadosProblemas);
                setNomeTurma(dadosTurma.nome);

                const sessoesPromises = dadosProblemas.map(async (p) => {
                    const sessoes = await listarSessoesPorProblema(p.id);
                    const arraySessoes = Array.isArray(sessoes) ? sessoes : (sessoes as any).content || [];
                    const concluidas = arraySessoes.filter((s: Sessao) => s.status === 'CONCLUIDA').length;
                    return { problemaId: p.id, totais: arraySessoes.length, concluidas };
                });

                const resultadosSessoes = await Promise.all(sessoesPromises);

                const mapaContagem: Record<string, { concluidas: number, totais: number }> = {};
                resultadosSessoes.forEach(res => {
                    mapaContagem[res.problemaId] = { concluidas: res.concluidas, totais: res.totais };
                });
                setContagemSessoes(mapaContagem);

            } catch (error) {
                console.error("Erro ao carregar os dados", error);
            } finally {
                setCarregando(false);
            }
        };
        carregarDados();
    }, [currentTurmaId]);

    return (
        <Box sx={{ minHeight: "100vh" }}>

            <Stack sx={{ maxWidth: "700px", margin: "0 auto", padding: "1rem", justifyContent: "center", alignItems: "center" }}>

                {/* Novo Header em formato de Abas */}
                <Box sx={{ width: "100%", mb: 3 }}>
                    <div className="titulo-linha" style={{ margin: 0 }}>
                        <h1 className="titulo-linha__nome">{nomeTurma || "Carregando..."}</h1>
                        <nav className="abas" aria-label="Seções da turma">
                            {ABAS.map((aba) => (
                                <Link
                                    key={aba.rotulo}
                                    to={`${base}${aba.caminho}`}
                                    className={aba.caminho === '/problemas' ? 'aba aba--ativa' : 'aba'}
                                    aria-current={aba.caminho === '/problemas' ? 'page' : undefined}
                                >
                                    {aba.rotulo}
                                </Link>
                            ))}
                        </nav>
                    </div>
                </Box>

                <Button
                    id="create-problem-button"
                    fullWidth
                    variant={"contained"}
                    color={"primary"}
                    startIcon={<AddIcon />}
                    onClick={() => setProblemaCriacao(true)}
                    sx={{ maxWidth: "450px" }}
                >
                    <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 14, color: "white" }}>
                        Criar novo problema
                    </Typography>
                </Button>

                <Stack direction="row" sx={{ width: "100%", maxWidth: "450px", justifyContent: "space-between", alignItems: "center", mt: 2 }}>
                    <Stack direction="row" sx={{ justifyContent: "left", alignItems: "center" }}>
                        <CalendarMonthIcon sx={{ mr: 1 }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "black" }}>
                            Todos os problemas
                        </Typography>
                    </Stack>
                </Stack>


                {/* Dialog de confirmação de exclusão */}
                <Dialog
                    open={Boolean(problemaExclusao)}
                    onClose={handleCloseDialog}
                    fullWidth
                    maxWidth="xs"
                >
                    <DialogTitle sx={{ fontWeight: 'bold' }}>
                        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-around" }}>
                            <Delete sx={{ color: "secondary.dark" }}></Delete>
                            Confirmar exclusão
                        </Stack>
                    </DialogTitle>
                    <DialogContent>
                        <Stack spacing={2}>
                            {erroExclusao && <Alert severity="error">{erroExclusao}</Alert>}
                            <DialogContentText>
                                Tem certeza que deseja excluir o <strong>{problemaExclusao?.titulo}</strong>? Esta ação não poderá ser desfeita.
                            </DialogContentText>
                        </Stack>
                    </DialogContent>
                    <DialogActions>
                        <Button
                            onClick={handleCloseDialog}
                            disabled={excluindo}
                        >
                            Cancelar
                        </Button>
                        <Button
                            onClick={handleConfirmDelete}
                            variant="contained"
                            disabled={excluindo}
                            sx={{ backgroundColor: "secondary.dark" }}
                        >
                            {excluindo ? 'Excluindo...' : 'Excluir'}
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Dialog de exclusão concluída */}
                <Dialog
                    open={Boolean(excluidoSucesso)}
                    fullWidth
                    maxWidth="xs"
                >
                    <DialogTitle sx={{ fontWeight: 'bold' }}>
                        Problema excluído
                    </DialogTitle>
                    <DialogContent>
                        <DialogContentText>
                            O problema foi excluído com sucesso.
                        </DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button
                            onClick={() => setExcluidoSucesso(false)}
                        >
                            OK
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Dialog de criação de problema */}
                <Dialog
                    open={Boolean(problemaCriacao)}
                    fullWidth
                    maxWidth="xs"
                >
                    <DialogTitle sx={{ fontWeight: 'bold' }}>
                        Criar novo problema
                    </DialogTitle>
                    <DialogContent>
                        {erroCriacao && (
                            <Alert severity="error" sx={{ mb: 2 }}>
                                {erroCriacao}
                            </Alert>
                        )}

                        <Stack direction="column" sx={{ alignItems: "left", justifyContent: "center" }}>
                            <Typography
                                sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}
                            >
                                Nome:
                            </Typography>

                            <Typography
                                sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "text.secondary" }}
                            >
                                <CustomInput type="name" onChange={(e) => setTitulo(e.target.value)} />
                            </Typography>
                        </Stack>

                        <Stack direction="column" sx={{ alignItems: "left", justifyContent: "center" }}>
                            <Typography
                                sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}
                            >
                                Data início:
                            </Typography>

                            <Typography
                                sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "text.secondary" }}
                            >
                                <CustomInput type="date" onChange={(e) => setDataInicio(e.target.value)} />
                            </Typography>
                        </Stack>

                        <Stack direction="column" sx={{ alignItems: "left", justifyContent: "center" }}>
                            <Typography
                                sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}
                            >
                                Data fim:
                            </Typography>

                            <Typography
                                sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "text.secondary" }}
                            >
                                <CustomInput type="date" onChange={(e) => setDataFim(e.target.value)} />
                            </Typography>
                        </Stack>

                        <Stack direction="row" sx={{ justifyContent: "right", alignItems: "right", width: "100%", mt: "10px", gap: "10px" }}>
                            <Button
                                onClick={handleCloseDialog}
                            >
                                Cancelar
                            </Button>
                            <Button
                                onClick={handleCriarProblema}
                                color="primary"
                                variant="contained"
                            >
                                {criando ? 'Salvando...' : 'Salvar'}
                            </Button>
                        </Stack>
                    </DialogContent>
                </Dialog>

                {/* Dialog de edição de problema */}
                <Dialog open={Boolean(problemaEdicao)} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>Editar problema</DialogTitle>
                    <DialogContent>
                        {erroEdicao && <Alert severity="error" sx={{ mb: 2 }}>{erroEdicao}</Alert>}

                        <Stack direction="column" sx={{ alignItems: "left", justifyContent: "center" }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Nome:</Typography>
                            <CustomInput type="name" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
                        </Stack>

                        <Stack direction="column" sx={{ alignItems: "left", justifyContent: "center", mt: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Data início:</Typography>
                            <CustomInput type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                        </Stack>

                        <Stack direction="column" sx={{ alignItems: "left", justifyContent: "center", mt: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Data fim:</Typography>
                            <CustomInput type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
                        </Stack>

                        <Stack direction="row" sx={{ justifyContent: "right", alignItems: "right", width: "100%", mt: "20px", gap: "10px" }}>
                            <Button onClick={handleCloseDialog}>Cancelar</Button>
                            <Button onClick={handleAtualizarProblema} color="primary" variant="contained">
                                {editando ? 'Salvando...' : 'Salvar Alterações'}
                            </Button>
                        </Stack>
                    </DialogContent>
                </Dialog>


            </Stack>
            {/* Renderiza a lista */}
            <Stack spacing={2} sx={{ maxWidth: "450px", margin: "0 auto", padding: "1rem", justifyContent: "center", alignItems: "center" }}>
                {carregando ? (
                    <CircularProgress />
                ) : problemas.length === 0 ? (
                    <Typography variant="body1">
                        Nenhum problema encontrado.
                    </Typography>
                ) : (
                    problemas.map((problema) => {
                        const contagem = contagemSessoes[problema.id] || { concluidas: 0, totais: 0 };
                        return (
                            <ProblemaCard
                                key={problema.id}
                                problema={problema}
                                sessoesConcluidas={contagem.concluidas}
                                sessoesTotais={contagem.totais}
                                onDelete={handleDeleteProblem}
                                onDetails={handleViewDetails}
                                onEdit={handleOpenEdit}
                            />
                        );
                    })
                )}
            </Stack>
        </Box>
    );
}