import { useState, useEffect } from "react";
import Header from "../../../shared/components/AppScreenHeader";
import { Alert, Box, Button, IconButton, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText, Stack, CircularProgress } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate, useParams } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import MenuIcon from "@mui/icons-material/Menu";
import { ProblemaCard } from "../components/ProblemaCard";
import { type Problema, excluirProblema, buscarProblemasPorTurma, criarProblema } from "../services/problemasService";
import { turmaService } from "../services/turmaService";
import CustomInput from "../../../shared/components/CustomInput";
import { Delete } from "@mui/icons-material";
import { listarSessoesPorProblema, type Sessao } from "../services/sessaoService";

export default function ProblemasPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const currentTurmaId = turmaId;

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

    const [nomeTurma, setNomeTurma] = useState<string>('');

    const [contagemSessoes, setContagemSessoes] = useState<Record<string, { concluidas: number, totais: number }>>({});


    const handleCloseDialog = () => {
        if (!excluindo && !criando) {
            setProblemaExclusao(null);
            setErroExclusao(null);
            setDataFim('');
            setDataInicio('');
            setErroCriacao(null);
            setProblemaCriacao(false);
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
            // Garante o formato seguro YYYY-MM-DD extraindo apenas os 10 primeiros caracteres, 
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
        navigate(`/problemas/${id}`);
    }

    useEffect(() => {
        const carregarDados = async () => {
            if (!currentTurmaId) {
                setCarregando(false);
                return;
            }
            try {
                // 1. Busca os problemas e os detalhes da turma
                const [dadosProblemas, dadosTurma] = await Promise.all([
                    buscarProblemasPorTurma(currentTurmaId),
                    turmaService.buscarPorId(currentTurmaId)
                ]);

                setProblemas(dadosProblemas);
                setNomeTurma(dadosTurma.nome);

                // 2. Busca as sessões de todos os problemas simultaneamente
                const sessoesPromises = dadosProblemas.map(async (p) => {
                    const sessoes = await listarSessoesPorProblema(p.id);

                    // Prevenção: caso a API retorne um Page do Spring Boot, pegamos o .content. Se for Array, usamos direto.
                    const arraySessoes = Array.isArray(sessoes) ? sessoes : (sessoes as any).content || [];

                    const concluidas = arraySessoes.filter((s: Sessao) => s.status === 'CONCLUIDA').length;
                    return { problemaId: p.id, totais: arraySessoes.length, concluidas };
                });

                const resultadosSessoes = await Promise.all(sessoesPromises);

                // 3. Monta o dicionário e atualiza o estado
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
        <Box
            sx={{
                minHeight: "100vh"
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem 1.25rem',
                    borderBottom: '1px solid #f0f0f0'
                }}
            >
                <VerticalLogo height={28} width={130} />
                <IconButton edge="end">
                    <MenuIcon sx={{ color: '#004d80' }} />
                </IconButton>
            </Box>

            <Stack sx={{ maxWidth: "450px", margin: "0 auto", padding: "1rem", justifyContent: "center", alignItems: "center" }}>

                {/* Nome da turma integrado no Header */}
                <Stack sx={{ width: "100%", justifyContent: "left" }}>
                    <Header title={nomeTurma || "Carregando..."} onBack={() => navigate(-1)} />
                </Stack>

                <Button
                    id="create-problem-button"
                    fullWidth
                    variant={"contained"}
                    color={"primary"}
                    startIcon={<AddIcon />}
                    onClick={() => setProblemaCriacao(true)}
                    sx={{ maxWidth: "360px" }}
                >
                    <Typography
                        sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 14, color: "white" }}
                    >
                        Criar novo problema
                    </Typography>
                </Button>


                <Stack direction="row" sx={{ width: "100%", maxWidth: "sm", justifyContent: "space-between", alignItems: "center", mt: 2 }}>

                    <Stack direction="row" sx={{ justifyContent: "left", alignItems: "center" }}>

                        <CalendarMonthIcon />

                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "black" }}
                        >
                            Todos os problemas
                        </Typography>
                    </Stack>

                    {/* TODO: Implementar filtro de problemas
                    <IconButton
                        id="filter-button"
                        onClick={() => {  }}
                        color="primary"
                    >
                        <FilterAltIcon />
                    </IconButton>
                    */}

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
                            />
                        );
                    })
                )}
            </Stack>
        </Box>
    );
}