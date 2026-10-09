import { useState, useEffect } from "react";
import Header from "../../../shared/components/AppScreenHeader";
import { Alert, Box, Button, IconButton, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import { Stack, CircularProgress } from "@mui/material";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import MenuIcon from "@mui/icons-material/Menu";
import { ProblemaCard } from "../components/ProblemaCard";
import { type Problema, excluirProblema } from "../services/problemasService";

export default function ProblemasPage() {
    const navigate = useNavigate();

    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [carregando, setCarregando] = useState<boolean>(true);

    // Estados do Dialog de Exclusão
    const [problemaExclusao, setProblemaExclusao] = useState<Problema | null>(null);
    const [excluindo, setExcluindo] = useState<boolean>(false);
    const [erroExclusao, setErroExclusao] = useState<string | null>(null);


    const handleCloseDialog = () => {
        if (!excluindo) {
            setProblemaExclusao(null);
            setErroExclusao(null);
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

    // TODO: Carrega a lista de problemas
    useEffect(() => {
        // Simulação de carregamento de problemas
        // Pega da tabela de associação de problemas da turma

        // TODO: Remover:
        setProblemas([
            { id: "1", nome: "Problema 1", data_inicio: "01/01/2023", data_fim: "01/01/2023", num_sessoes: 0, nota_media: 0 },
            { id: "2", nome: "Problema 2", data_inicio: "02/01/2023", data_fim: "02/01/2023", num_sessoes: 3, nota_media: 7.0 },
            { id: "3", nome: "Problema 3", data_inicio: "03/01/2023", data_fim: "03/01/2023", num_sessoes: 4, nota_media: 9.0 },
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
                    //onClick={() => navigate("")}
                    sx={{ maxWidth: "360px" }}
                >
                    Criar novo problema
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

                    <IconButton
                        id="filter-button"
                        //onClick={() => navigate("")}
                        color="primary"
                    >
                        <FilterAltIcon />
                    </IconButton>

                </Stack>


                <Dialog
                    open={Boolean(problemaExclusao)}
                    onClose={handleCloseDialog}
                    fullWidth
                    maxWidth="xs"
                >
                    <DialogTitle sx={{ fontWeight: 'bold' }}>
                        Confirmar exclusão
                    </DialogTitle>
                    <DialogContent>
                        <Stack spacing={2}>
                            {erroExclusao && <Alert severity="error">{erroExclusao}</Alert>}
                            <DialogContentText>
                                Tem certeza que deseja excluir o problema <strong>{problemaExclusao?.nome}</strong>? Esta ação não poderá ser desfeita.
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
                            color="error"
                            variant="contained"
                            disabled={excluindo}
                        >
                            {excluindo ? 'Excluindo...' : 'Excluir'}
                        </Button>
                    </DialogActions>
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
                            <ProblemaCard key={problema.id} data={problema} onDelete={handleDeleteProblem} />
                        ))
                    )}
                </Stack>
        </Box>
    );
}