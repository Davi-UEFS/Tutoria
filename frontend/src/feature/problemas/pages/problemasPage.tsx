import { useState, useEffect } from "react";
import Header from "../../../shared/components/AppScreenHeader";
import {
    Alert, Box, Button, IconButton, Typography,
    Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import { Stack, CircularProgress } from "@mui/material";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import MenuIcon from "@mui/icons-material/Menu";
import { ProblemaCard } from "../components/ProblemaCard";
import { type Problema, excluirProblema, buscarProblemas, criarProblema } from "../services/problemasService";
import CustomInput from "../../../shared/components/CustomInput";
import { Delete } from "@mui/icons-material";

export default function ProblemasPage() {
    const navigate = useNavigate();

    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [carregando, setCarregando] = useState<boolean>(true);

    // Estados do Dialog de Exclusão
    const [problemaExclusao, setProblemaExclusao] = useState<Problema | null>(null);
    const [excluindo, setExcluindo] = useState<boolean>(false);
    const [erroExclusao, setErroExclusao] = useState<string | null>(null);
    const [excluidoSucesso, setExcluidoSucesso] = useState<boolean>(false);

    // Estados do Dialog de Criação
    const [problemaCriacao, setProblemaCriacao] = useState<boolean>(false);
    const [dataInicio, setDataInicio] = useState<string>('');
    const [dataFim, setDataFim] = useState<string>('');
    const [erroCriacao, setErroCriacao] = useState<string | null>(null);
    const [criando, setCriando] = useState<boolean>(false);
    const [name, setName] = useState<string>('');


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
                setProblemaExclusao(null);
                setErroExclusao(null);
            } catch (err: unknown) {
                if (err instanceof Error) {
                    setErroExclusao(err.message);
                } else {
                    setErroExclusao("Ocorreu um erro inesperado ao excluir o problema.");
                }
            } finally {
                setExcluindo(false);
            }
        }
    }

    const handleDeleteProblem = (id: string) => {
        const problema = problemas.find(p => p.id === id);
        if (problema) {
            setProblemaExclusao(problema);
        }
    }

    const handleCriarProblema = async () => {
        if (!dataInicio || !dataFim || !name) {
            setErroCriacao("Por favor, preencha todos os campos.");
            return;
        }
        if (new Date(dataInicio) > new Date(dataFim)) {
            setErroCriacao("A data de início não pode ser maior que a data de fim.");
            return;
        }
        if (problemas.filter(problema => problema.nome === name).length !== 0) {
            setErroCriacao("O nome já é utilizado por outro problema.");
            return;
        }

        setErroCriacao(null);
        setCriando(true);

        try {
            const novoProblema = await criarProblema({
                nome: `Problema ${problemas.length + 1}`,
                data_inicio: dataInicio,
                data_fim: dataFim
            });
            setProblemas([...problemas, novoProblema]);
            setProblemaCriacao(false);
            setDataInicio('');
            setDataFim('');
        } catch (error) {
            if (error instanceof Error) {
                setErroCriacao(error.message);
            } else {
                setErroCriacao("Ocorreu um erro inesperado ao criar o problema.");
            }
        } finally {
            setCriando(false);
        }
    }

    const handleViewDetails = (id: string) => {
        navigate(`/problemas/${id}`);
    }

    // TODO: Carrega a lista de problemas
    useEffect(() => {
        // Simulação de carregamento de problemas
        // Pega da tabela de associação de problemas da turma

        // TODO: Remover:
        setProblemas([
            { id: "1", nome: "Problema 1", data_inicio: "01/01/2023", data_fim: "01/01/2023" },
            { id: "2", nome: "Problema 2", data_inicio: "02/01/2023", data_fim: "02/01/2023" },
            { id: "3", nome: "Problema 3", data_inicio: "03/01/2023", data_fim: "03/01/2023" },
        ]);
        setCarregando(false);
    }, []);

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

                <Stack sx={{ width: "100%", justifyContent: "left" }}>
                    <Header title="[Nome da turma]" onBack={() => navigate(-1)} />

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
                        <Stack direction = "row" sx={{alignItems:"center", justifyContent:"space-around"}}>
                            <Delete sx={{color:"secondary.dark"}}></Delete>
                            Confirmar exclusão
                        </Stack>
                    </DialogTitle>
                    <DialogContent>
                        <Stack spacing={2}>
                            {erroExclusao && <Alert severity="error">{erroExclusao}</Alert>}
                            <DialogContentText>
                                Tem certeza que deseja excluir o <strong>{problemaExclusao?.nome}</strong>? Esta ação não poderá ser desfeita.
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
                            sx={{backgroundColor:"secondary.dark"}}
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
                                <CustomInput type="name" onChange={(e) => setName(e.target.value)} />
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
                    problemas.map((problema) => (
                        <ProblemaCard key={problema.id} data={problema} onDelete={handleDeleteProblem} onDetails={handleViewDetails} />
                    ))
                )}
            </Stack>
        </Box>
    );
}