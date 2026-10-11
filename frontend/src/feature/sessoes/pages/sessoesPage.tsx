import React, { useState, useEffect } from "react";
import { Alert, Box, Button, IconButton, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText, Stack, CircularProgress } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SettingsIcon from "@mui/icons-material/Settings";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import { useNavigate, useParams } from "react-router-dom";
import MenuIcon from "@mui/icons-material/Menu";
import DeleteIcon from "@mui/icons-material/Delete";
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';

// Simulando os componentes compartilhados baseando-se no problemasPage.tsx
import Header from "../../../shared/components/AppScreenHeader";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import CustomInput from "../../../shared/components/CustomInput";

// TODO: Trocar mock por implementação
export interface Sessao {
    id: string;
    problemaId: string;
    status: string;
    observacaoGeral: string;
    data: string;
}

// TODO: Trocar mock por implementação
let mockSessoes: Sessao[] = [
    { id: "1", problemaId: "prob-2", status: "Concluída", observacaoGeral: "Obs geral", data: "2026-10-11" },
    { id: "2", problemaId: "prob-2", status: "Concluída", observacaoGeral: "Obs geral", data: "2026-10-07" },
    { id: "3", problemaId: "prob-2", status: "Concluída", observacaoGeral: "Obs geral", data: "2026-10-04" },
    { id: "4", problemaId: "prob-2", status: "Andamento", observacaoGeral: "Obs geral", data: "2026-10-13" }
];

// TODO: Trocar mock por implementação
const buscarSessoesMock = async (problemaId: string): Promise<Sessao[]> => {
    return new Promise((resolve) => setTimeout(() => resolve(mockSessoes.filter(s => s.problemaId === problemaId || problemaId === "mock")), 500));
};

// TODO: Trocar mock por implementação
const criarSessaoMock = async (novaSessao: Partial<Sessao>): Promise<Sessao> => {
    const sessao: Sessao = {
        id: Math.random().toString(36).substring(2, 9),
        problemaId: novaSessao.problemaId || "mock-prob-id",
        status: novaSessao.status || "Andamento",
        observacaoGeral: novaSessao.observacaoGeral || "",
        data: novaSessao.data || new Date().toISOString()
    };
    mockSessoes = [sessao, ...mockSessoes];
    return new Promise((resolve) => setTimeout(() => resolve(sessao), 500));
};

// TODO: Trocar mock por implementação
const excluirSessaoMock = async (id: string): Promise<void> => {
    mockSessoes = mockSessoes.filter(s => s.id !== id);
    return new Promise((resolve) => setTimeout(resolve, 500));
};

export default function SessoesPage() {
    const navigate = useNavigate();
    const { problemaId } = useParams<{ problemaId: string }>();
    const currentProblemaId = problemaId || "mock";

    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [carregando, setCarregando] = useState<boolean>(true);

    const [sessaoExclusao, setSessaoExclusao] = useState<Sessao | null>(null);
    const [excluindo, setExcluindo] = useState<boolean>(false);
    const [erroExclusao, setErroExclusao] = useState<string | null>(null);
    const [excluidoSucesso, setExcluidoSucesso] = useState<boolean>(false);

    const [sessaoCriacao, setSessaoCriacao] = useState<boolean>(false);
    const [data, setData] = useState<string>('');
    const [observacaoGeral, setObservacaoGeral] = useState<string>('');
    const [status, setStatus] = useState<string>('Andamento');
    const [erroCriacao, setErroCriacao] = useState<string | null>(null);
    const [criando, setCriando] = useState<boolean>(false);

    const handleCloseDialog = () => {
        if (!excluindo && !criando) {
            setSessaoExclusao(null);
            setErroExclusao(null);
            setData('');
            setObservacaoGeral('');
            setErroCriacao(null);
            setSessaoCriacao(false);
        }
    }

    const handleConfirmDelete = async () => {
        if (sessaoExclusao) {
            try {
                setExcluindo(true);
                setErroExclusao(null);
                await excluirSessaoMock(sessaoExclusao.id);
                setSessoes(sessoes.filter(s => s.id !== sessaoExclusao.id));
                setExcluidoSucesso(true);
            } catch (err: any) {
                setErroExclusao(err.message || "Ocorreu um erro ao excluir.");
            } finally {
                setExcluindo(false);
                setSessaoExclusao(null);
            }
        }
    }

    const handleCriarSessao = async () => {
        if (!data || !status) {
            setErroCriacao("Por favor, preencha os campos obrigatórios (Data e Status).");
            return;
        }

        setErroCriacao(null);
        setCriando(true);

        try {
            const formatacaoSegura = data.substring(0, 10);
            const novaSessao = await criarSessaoMock({
                problemaId: currentProblemaId,
                data: formatacaoSegura,
                observacaoGeral,
                status
            });

            setSessoes([novaSessao, ...sessoes]);
            handleCloseDialog();
        } catch (error: any) {
            setErroCriacao(error.message || "Ocorreu um erro ao criar a sessão.");
        } finally {
            setCriando(false);
        }
    }

    useEffect(() => {
        const carregarSessoes = async () => {
            try {
                const dados = await buscarSessoesMock(currentProblemaId);
                setSessoes(dados);
            } catch (error) {
                console.error("Erro ao carregar as sessões", error);
            } finally {
                setCarregando(false);
            }
        };
        carregarSessoes();
    }, [currentProblemaId]);

    const renderDateBox = (dateString: string) => {
        const date = new Date(dateString);
        // Garantindo consistência de fuso usando UTC no dia, caso queira
        // const month = date.toLocaleString('pt-BR', { month: 'short', timeZone: 'UTC' }).toUpperCase();
        // const day = date.getUTCDate().toString().padStart(2, '0');
        const month = date.toLocaleString('pt-BR', { month: 'short' }).toUpperCase();
        const day = date.getDate().toString().padStart(2, '0');

        return (
            <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: 44, height: 44, backgroundColor: "#DCE9FF", borderRadius: "12px" }}>
                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "10.4px", lineHeight: "10px", color: "#006194", textTransform: "uppercase" }}>{month}</Typography>
                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "18.4px", lineHeight: "18px", color: "#006194", mt: 0.5 }}>{day}</Typography>
            </Box>
        );
    }

    // Ordenar as sessões por data do mais antigo para o mais novo
    const sessoesOrdenadas = [...sessoes].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());

    return (
        <Box sx={{ minHeight: "100vh", backgroundColor: "#FFFFFF" }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', borderBottom: '1px solid #f0f0f0' }}>
                <VerticalLogo height={28} width={130} />
                <IconButton edge="end">
                    <MenuIcon sx={{ color: '#004d80' }} />
                </IconButton>
            </Box>

            <Stack sx={{ maxWidth: "450px", margin: "0 auto", padding: "1rem", alignItems: "center" }}>

                <Stack sx={{ width: "100%", alignItems: "center", position: "relative" }}>
                    <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "20px", color: "#046BB5", mb: 3 }}>
                        Engenharia de Software
                    </Typography>
                </Stack>

                <Button fullWidth variant="contained" sx={{ backgroundColor: "#056AB5", borderRadius: "15px", height: "42px", mb: 2, textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: "14px" }} startIcon={<AddIcon />} onClick={() => setSessaoCriacao(true)}>
                    Criar Nova Sessão
                </Button>

                <Button fullWidth variant="outlined" sx={{ borderColor: "#056AB5", color: "#056AB5", borderRadius: "12px", height: "42px", mb: 4, textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px" }} startIcon={<SettingsIcon />}>
                    Editar PBL Atual
                </Button>

                <Stack direction="row" sx={{ width: "100%", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                    <Stack direction="row" sx={{ alignItems: "center", gap: "8px" }}>
                        <Box sx={{ width: "15px", height: "16px", backgroundColor: "#006194", borderRadius: "2px" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>
                    <IconButton size="small">
                        <FilterAltIcon sx={{ color: "#1E1E1E", fontSize: "20px" }} />
                    </IconButton>
                </Stack>

                {carregando ? (
                    <CircularProgress />
                ) : sessoesOrdenadas.length === 0 ? (
                    <Typography>Nenhuma sessão encontrada.</Typography>
                ) : (
                    <Stack spacing={2} sx={{ width: "100%" }}>
                        {sessoesOrdenadas.map((sessao, index) => {
                            const tituloSessao = `Sessão ${(index + 1).toString().padStart(2, '0')}`;
                            return (
                            <Box key={sessao.id} sx={{ backgroundColor: "#F2F2F2", borderRadius: "12px", p: 2, boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.05)", position: "relative" }}>
                                <IconButton
                                    size="small"
                                    onClick={() => setSessaoExclusao(sessao)}
                                    sx={{ position: "absolute", top: 8, right: 8, color: "#3F4850" }}
                                >
                                    <DeleteIcon fontSize="small" />
                                </IconButton>
                                <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
                                    {renderDateBox(sessao.data)}
                                    <Stack>
                                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>{tituloSessao}</Typography>
                                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 400, fontSize: "13px", color: "#3F4850" }}>Problema 2</Typography>
                                        <Box sx={{ display: "inline-flex", px: 1, py: 0.2, mt: 0.5, backgroundColor: sessao.status === "Concluída" ? "#DCE9FF" : "#FFDBCA", borderRadius: "9999px" }}>
                                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "11px", color: sessao.status === "Concluída" ? "#006947" : "#341100", letterSpacing: "0.66px", textTransform: "uppercase" }}>
                                                {sessao.status}
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </Stack>

                                <Stack direction="row" sx={{ justifyContent: "flex-end", alignItems: "center", borderTop: "1px solid #E0E0E0", pt: 1.5 }}>
                                    <Button size="small" endIcon={<ArrowForwardIosIcon sx={{ fontSize: "10px" }} />} sx={{ color: "#006194", textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px" }}>
                                        Detalhe
                                    </Button>
                                </Stack>
                            </Box>
                            )
                        })}
                    </Stack>
                )}

                {/* Estrutura de Dialogs */}
                <Dialog open={Boolean(sessaoExclusao)} onClose={handleCloseDialog} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>
                        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-around" }}>
                            <DeleteIcon sx={{ color: "secondary.dark" }} /> Confirmar exclusão
                        </Stack>
                    </DialogTitle>
                    <DialogContent>
                        <Stack spacing={2}>
                            {erroExclusao && <Alert severity="error">{erroExclusao}</Alert>}
                            <DialogContentText>
                                Tem certeza que deseja excluir esta sessão? Esta ação não poderá ser desfeita.
                            </DialogContentText>
                        </Stack>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleCloseDialog} disabled={excluindo}>Cancelar</Button>
                        <Button onClick={handleConfirmDelete} variant="contained" disabled={excluindo} sx={{ backgroundColor: "secondary.dark" }}>
                            {excluindo ? 'Excluindo...' : 'Excluir'}
                        </Button>
                    </DialogActions>
                </Dialog>

                <Dialog open={Boolean(excluidoSucesso)} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>Sessão excluída</DialogTitle>
                    <DialogContent>
                        <DialogContentText>A sessão foi excluída com sucesso.</DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setExcluidoSucesso(false)}>OK</Button>
                    </DialogActions>
                </Dialog>

                <Dialog open={Boolean(sessaoCriacao)} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>Criar nova sessão</DialogTitle>
                    <DialogContent>
                        {erroCriacao && <Alert severity="error" sx={{ mb: 2 }}>{erroCriacao}</Alert>}

                        <Stack direction="column" sx={{ mb: 2, mt: 1 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Data:</Typography>
                            <CustomInput type="date" onChange={(e: any) => setData(e.target.value)} />
                        </Stack>

                        <Stack direction="column" sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Status:</Typography>
                            <CustomInput type="text" onChange={(e: any) => setStatus(e.target.value)} placeholder="Andamento / Concluída" />
                        </Stack>

                        <Stack direction="column" sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Observação Geral:</Typography>
                            <CustomInput type="text" onChange={(e: any) => setObservacaoGeral(e.target.value)} />
                        </Stack>

                        <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 2, gap: 1 }}>
                            <Button onClick={handleCloseDialog}>Cancelar</Button>
                            <Button onClick={handleCriarSessao} color="primary" variant="contained">
                                {criando ? 'Salvando...' : 'Salvar'}
                            </Button>
                        </Stack>
                    </DialogContent>
                </Dialog>

            </Stack>
        </Box>
    );
}