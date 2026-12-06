import { useState,  useMemo } from "react";
// O Header antigo foi removido
import { Alert, Box, Button, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText, Stack, CircularProgress, Paper } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate, useParams } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { ProblemaCard } from "../components/ProblemaCard";
import { type Problema } from "../../../shared/services/problemasService";
import CustomInput from "../../../shared/components/CustomInput";
import { Delete } from "@mui/icons-material";
import { useBuscarTodasSessoesDaTurma } from "../../../shared/hooks/query/useBuscarTodasSessoesDaTurma";
import { useBuscarTurmaPorId } from "../../../shared/hooks/query/useBuscarTurmaPorId";
import { useExcluirProblema } from "../../../shared/hooks/delete/useExcluirProblema";
import { useCriarProblema } from "../../../shared/hooks/create/useCriarProblema";
import { useAtualizarProblema } from "../../../shared/hooks/update/useAtualizarProblema";
import { useBuscarProblemasDaTurma } from "../../../shared/hooks/query/useBuscarProblemasDaTurma";
import '../../turmas/pages/SalaGeralPage.css'; // Importando estilos das abas
import { TurmaNavegacao } from "../../turmas/components/TurmaNavegacao";
import { FeedbackSnackbar } from "../../../shared/components/FeedbackSnackbar";
import { rolarParaInicio } from "../../../shared/utils/ui";

export default function ProblemasPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const currentTurmaId = turmaId;

    const { data: sessoesData, isLoading: carregandoSessoes, error: erroSessoes } = useBuscarTodasSessoesDaTurma(currentTurmaId || '');
    const { data: problemas, isLoading: carregandoProblemas, error: erroProblemas } = useBuscarProblemasDaTurma(currentTurmaId || '');
    const { data: turma, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(currentTurmaId || '');
    const erro = erroProblemas || erroSessoes || erroTurma;
    const carregando = carregandoProblemas || carregandoSessoes || carregandoTurma;
    const acoesDesabilitadas = turma?.ativa !== true;

    const contagemSessoes = useMemo(() => {
        const mapa = new Map<string, { concluidas: number; totais: number }>();
        if (sessoesData) {
            sessoesData.forEach(s => {
                const problemaId = s.problemaId;
                if (!mapa.has(problemaId)) {
                    mapa.set(problemaId, { concluidas: 0, totais: 0 });
                }
                const contagem = mapa.get(problemaId);
                if (contagem) {
                    contagem.totais += 1;
                    if (s.status === 'CONCLUIDA') {
                        contagem.concluidas += 1;
                    }
                }
            });
        }
        return mapa;
    }, [sessoesData]);

    const excluirProblema = useExcluirProblema();
    const criarProblema = useCriarProblema();
    const atualizarProblema = useAtualizarProblema();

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

    const [feedback, setFeedback] = useState<string | null>(null);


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
        if (problemaExclusao && !acoesDesabilitadas) {
            try {
                setExcluindo(true);
                setErroExclusao(null);
                await excluirProblema.mutateAsync(problemaExclusao.id);
                setExcluidoSucesso(true);
                rolarParaInicio();
            } catch (err: any) {
                setErroExclusao(err.message || "Ocorreu um erro ao excluir.");
                setFeedback(err.message || "Ocorreu um erro ao excluir.");
            } finally {
                setExcluindo(false);
                setProblemaExclusao(null);
            }
        }
    }

    const handleDeleteProblem = (id: string) => {
        if (acoesDesabilitadas) return;
        const problema = problemas?.find(p => p.id === id);
        if (problema) setProblemaExclusao(problema);
    }

    // Abre o modal de edição e preenche os dados
    const handleOpenEdit = (id: string) => {
        if (acoesDesabilitadas) return;
        const problema = problemas?.find(p => p.id === id);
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
        if (!problemaEdicao || acoesDesabilitadas) return;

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

            await atualizarProblema.mutateAsync({
                id: problemaEdicao.id,
                dados: {
                    titulo,
                    dataInicio: formatacaoSeguraInicio,
                    dataFim: formatacaoSeguraFim
                }
            });
            setEditando(false);
            handleCloseDialog();
            rolarParaInicio();
        } catch (error: any) {
            setErroEdicao(error.message || "Ocorreu um erro ao atualizar o problema.");
            setFeedback(error.message || "Ocorreu um erro ao atualizar o problema.");
        } finally {
            setEditando(false);
        }
    }

    const handleCriarProblema = async () => {
        if (acoesDesabilitadas) return;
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

            await criarProblema.mutateAsync({
                turmaId: currentTurmaId,
                dados: {
                    titulo,
                    dataInicio: formatacaoSeguraInicio,
                    dataFim: formatacaoSeguraFim
                }
            });
            setProblemaCriacao(false);
            setDataInicio('');
            setDataFim('');
            setTitulo('');
            rolarParaInicio();
        } catch (error: any) {
            setErroCriacao(error.message || "Ocorreu um erro ao criar o problema.");
            setFeedback(error.message || "Ocorreu um erro ao criar o problema.");
        } finally {
            setCriando(false);
        }
    }

    const handleViewDetails = (id: string) => {
        // Agora navegando com o turmaId na URL
        navigate(`/turmas/${currentTurmaId}/problemas/${id}`);
    }

    if (carregando) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Box sx={{ margin: '48px 0', textAlign: 'center', color: 'var(--tutoria-texto-secundario, #7c8a9c)' }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", mb: 2 }}>
                            Carregando dados da turma...
                        </Typography>
                        <CircularProgress size={30} sx={{ color: 'var(--tutoria-texto-secundario, #7c8a9c)' }} />
                    </Box>
                </div>
            </div>
        );
    }

    if (erro) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Alert severity="error" sx={{ mt: 4 }}>{erro.message}</Alert>
                    <Stack sx={{ alignItems: 'center', mt: 2 }}>
                        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
                            Voltar
                        </Button>
                    </Stack>
                </div>
            </div>
        );
    }

    return (
        <div className="sala">
            <div className="sala__conteudo">

                {/* Header EXATAMENTE igual ao de SalaGeralPage */}
                <TurmaNavegacao turmaId={turmaId} />
                {turma && !turma.ativa && (
                    <Alert severity="info" sx={{ mt: 2 }}>Turma inativa: criação e edição de problemas estão desabilitadas.</Alert>
                )}

                {/* Container centralizado para a lista de problemas */}
                <Stack
                    sx={{
                        width: "100%",
                        maxWidth: "1100px",
                        margin: "0 auto",
                        mt: 4,
                        px: 2,
                        alignItems: "stretch",
                    }}
                >

                    {(problemas?.length ?? 0) > 0 && (
                        <Button
                            id="create-problem-button"
                            fullWidth
                            variant="contained"
                            color="primary"
                            startIcon={<AddIcon />}
                            disabled={acoesDesabilitadas}
                            onClick={() => setProblemaCriacao(true)}
                            sx={{
                                borderRadius: "15px",
                                height: "42px",
                                mb: 3,
                                textTransform: "none",
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 500,
                                fontSize: "14px",
                            }}
                        >
                            Criar novo problema
                        </Button>
                    )}

                    <Stack direction="row" sx={{ justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "var(--tutoria-texto, #000)" }}>
                            Todos os problemas
                        </Typography>
                    </Stack>

                    {/* Dialogs de confirmação e formulários */}
                    <Dialog open={Boolean(problemaExclusao)} onClose={handleCloseDialog} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: 'bold' }}>
                            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "flex-start", gap: 1.5 }}>
                                <Delete sx={{ color: "secondary.dark" }} />
                                Confirmar exclusão
                            </Stack>
                        </DialogTitle>
                        <DialogContent>
                            <Stack spacing={2}>
                                {erroExclusao && <Alert severity="error">{erroExclusao}</Alert>}
                                <DialogContentText>
                                    Tem certeza que deseja excluir o <strong>{problemaExclusao?.titulo}</strong>?
                                    As sessões associadas ao problema serão arquivadas.
                                    Esta ação não poderá ser desfeita.
                                </DialogContentText>
                            </Stack>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={handleCloseDialog} disabled={excluindo}>Cancelar</Button>
                            <Button onClick={handleConfirmDelete} variant="contained" disabled={excluindo || acoesDesabilitadas} sx={{ backgroundColor: "secondary.dark" }}>
                                {excluindo ? 'Excluindo...' : 'Excluir'}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog open={Boolean(excluidoSucesso)} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: 'bold' }}>Problema excluído</DialogTitle>
                        <DialogContent>
                            <DialogContentText>O problema foi excluído com sucesso.</DialogContentText>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setExcluidoSucesso(false)}>OK</Button>
                        </DialogActions>
                    </Dialog>

                    {/* Dialog de criação de problema */}
                    <Dialog open={Boolean(problemaCriacao)} onClose={handleCloseDialog} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: 'bold' }}>Criar novo problema</DialogTitle>
                        <DialogContent>
                            {erroCriacao && <Alert severity="error" sx={{ mb: 2 }}>{erroCriacao}</Alert>}
                            <Stack direction="column" sx={{ alignItems: "flex-start", justifyContent: "center" }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Nome:</Typography>
                                <CustomInput type="name" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
                            </Stack>
                            <Stack direction="column" sx={{ alignItems: "flex-start", justifyContent: "center", mt: 2 }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Data início:</Typography>
                                <CustomInput type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                            </Stack>
                            <Stack direction="column" sx={{ alignItems: "flex-start", justifyContent: "center", mt: 2 }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Data fim:</Typography>
                                <CustomInput type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
                            </Stack>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={handleCloseDialog} disabled={criando}>Cancelar</Button>
                            <Button onClick={handleCriarProblema} color="primary" variant="contained" disabled={criando || acoesDesabilitadas}>
                                {criando ? 'Salvando...' : 'Salvar'}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    {/* Dialog de edição de problema */}
                    <Dialog open={Boolean(problemaEdicao)} onClose={handleCloseDialog} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: 'bold' }}>Editar problema</DialogTitle>
                        <DialogContent>
                            {erroEdicao && <Alert severity="error" sx={{ mb: 2 }}>{erroEdicao}</Alert>}
                            <Stack direction="column" sx={{ alignItems: "flex-start", justifyContent: "center" }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Nome:</Typography>
                                <CustomInput type="name" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
                            </Stack>
                            <Stack direction="column" sx={{ alignItems: "flex-start", justifyContent: "center", mt: 2 }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Data início:</Typography>
                                <CustomInput type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                            </Stack>
                            <Stack direction="column" sx={{ alignItems: "flex-start", justifyContent: "center", mt: 2 }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Data fim:</Typography>
                                <CustomInput type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
                            </Stack>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={handleCloseDialog} disabled={editando}>Cancelar</Button>
                            <Button onClick={handleAtualizarProblema} color="primary" variant="contained" disabled={editando || acoesDesabilitadas}>
                                {editando ? 'Salvando...' : 'Salvar Alterações'}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    {/* Renderiza a lista de problemas */}
                    <Stack spacing={2} sx={{ width: "100%", justifyContent: "center", alignItems: "center" }}>
                        {carregando ? (
                            <Box sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%" }}>
                                <CircularProgress size={30} sx={{ color: "var(--tutoria-texto-secundario, #7c8a9c)" }} />
                            </Box>
                        ) : (problemas?.length ?? 0) === 0 ? (
                            <Paper
                                variant="outlined"
                                sx={{
                                    width: '100%',
                                    my: 2,
                                    p: { xs: 3, sm: 4 },
                                    borderRadius: 3,
                                    textAlign: 'center',
                                }}
                            >
                                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                    Nenhum problema cadastrado
                                </Typography>
                                <Typography color="text.secondary" sx={{ mt: 0.75, mb: 2 }}>
                                    Crie o primeiro problema para planejar sessões da turma.
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<AddIcon />}
                                    disabled={acoesDesabilitadas}
                                    onClick={() => setProblemaCriacao(true)}
                                >
                                    Criar novo problema
                                </Button>
                            </Paper>
                        ) : (
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                                gap: 2,
                                width: "100%",
                                justifyItems: "center",
                                justifyContent: "stretch"
                            }}>
                                {problemas?.map((problema) => {
                                    const contagem = contagemSessoes.get(problema.id) || { concluidas: 0, totais: 0 };
                                    return (
                                        <ProblemaCard
                                            key={problema.id}
                                            problema={problema}
                                            sessoesConcluidas={contagem.concluidas}
                                            sessoesTotais={contagem.totais}
                                            onDelete={handleDeleteProblem}
                                            onDetails={handleViewDetails}
                                            onEdit={handleOpenEdit}
                                            acoesDesabilitadas={acoesDesabilitadas}
                                        />
                                    );
                                })}
                            </Box>
                        )}
                    </Stack>
                    <FeedbackSnackbar message={feedback} onClose={() => setFeedback(null)} />
                </Stack>
            </div>
        </div>
    );
}
