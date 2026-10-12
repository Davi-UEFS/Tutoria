import React, { useState, useEffect } from "react";
import {
    Alert, Box, Button, IconButton, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText,
    Stack, CircularProgress
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
//import SettingsIcon from "@mui/icons-material/Settings";
//import FilterAltIcon from "@mui/icons-material/FilterAlt";
import { useNavigate, useParams } from "react-router-dom";
import MenuIcon from "@mui/icons-material/Menu";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";

import Header from "../../../shared/components/AppScreenHeader";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import CustomInput from "../../../shared/components/CustomInput";
import { SessaoCard } from "../../../shared/components/SessaoCard";
import { SessaoStatusSelect } from "../components/SessaoStatusSelect";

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
    { id: "4", problemaId: "prob-2", status: "Em andamento", observacaoGeral: "Obs geral", data: "2026-10-13" }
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

// TODO: Trocar mock por implementação
export const editarSessaoMock = async (id: string, dadosAtualizados: Partial<Sessao>): Promise<Sessao> => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const index = mockSessoes.findIndex(s => s.id === id);

            if (index === -1) {
                reject(new Error("Sessão não encontrada."));
                return;
            }

            // Cria um novo objeto mesclando os dados antigos com os novos
            const sessaoAtualizada: Sessao = {
                ...mockSessoes[index],
                ...dadosAtualizados
            };

            // Atualiza o "banco de dados" mock
            mockSessoes[index] = sessaoAtualizada;

            resolve(sessaoAtualizada);
        }, 500);
    });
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

    const [sessaoEdicao, setSessaoEdicao] = useState<Sessao | null>(null);
    const [editando, setEditando] = useState<boolean>(false);
    const [erroEdicao, setErroEdicao] = useState<string | null>(null);

    const handleCloseDialog = () => {
        if (!excluindo && !criando && !editando) {
            setSessaoExclusao(null);
            setErroExclusao(null);
            setData('');
            setObservacaoGeral('');
            setErroCriacao(null);
            setSessaoCriacao(false);
            setSessaoEdicao(null);
            setEditando(false);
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

    const handleEditarSessao = async () => {
        if (sessaoEdicao) {
            if (!data || !status) {
                setErroEdicao("Por favor, preencha os campos obrigatórios (Data e Status).");
                return;
            }

            setErroEdicao(null);
            setEditando(true);

            try {
                const sessaoEditada = await editarSessaoMock(sessaoEdicao.id, {
                    status: status,
                    observacaoGeral: observacaoGeral,
                    data: data
                });

                setSessoes(sessoesAtuais =>
                    sessoesAtuais.map(s => s.id === sessaoEditada.id ? sessaoEditada : s)
                );
                handleCloseDialog();
            } catch (error: any) {
                setErroEdicao(error.message || "Ocorreu um erro ao editar a sessão.");
            } finally {
                setEditando(false);
            }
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

    const handleOnDelete = (sessao: Sessao) => {
        if (sessao) setSessaoExclusao(sessao);
    }

    const handleOnEdit = (sessao: Sessao) => {
        if (sessao) {
            setData(sessao.data);
            setStatus(sessao.status);
            setObservacaoGeral(sessao.observacaoGeral);
            setSessaoEdicao(sessao);
        }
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
                    <Header title="Sessões" onBack={() => navigate(-1)} />
                </Stack>

                <Button fullWidth variant="contained" sx={{ backgroundColor: "#056AB5", borderRadius: "15px", height: "42px", mb: 2, textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: "14px" }} startIcon={<AddIcon />} onClick={() => setSessaoCriacao(true)}>
                    Criar Nova Sessão
                </Button>

                {/* TODO: Verificar se esse botão realmente existe
                <Button fullWidth variant="outlined" sx={{ borderColor: "#056AB5", color: "#056AB5", borderRadius: "12px", height: "42px", mb: 4, textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px" }} startIcon={<SettingsIcon />}>
                    Editar PBL Atual
                </Button>
                */}

                <Stack direction="row" sx={{ width: "100%", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                    <Stack direction="row" sx={{ alignItems: "center", gap: "8px" }}>
                        <CalendarMonthIcon />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>
                    {/* TODO: Implementar filter
                    <IconButton size="small">
                        <FilterAltIcon sx={{ color: "#1E1E1E", fontSize: "20px" }} />
                    </IconButton>
                    */}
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
                                <SessaoCard
                                    key={sessao.id}
                                    sessao={sessao}
                                    titulo={tituloSessao}
                                    nomeProblema="Problema 2"
                                    onDelete={handleOnDelete}
                                    onEdit={handleOnEdit}
                                />
                            )
                        })}
                    </Stack>
                )}

                {/* Dialog de escluir sessão */}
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

                {/* Dialog de sessão excluída com sucesso */}
                <Dialog open={Boolean(excluidoSucesso)} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>Sessão excluída</DialogTitle>
                    <DialogContent>
                        <DialogContentText>A sessão foi excluída com sucesso.</DialogContentText>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setExcluidoSucesso(false)}>OK</Button>
                    </DialogActions>
                </Dialog>

                {/* Dialog de criar sessão */}
                <Dialog open={Boolean(sessaoCriacao)} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>Criar nova sessão</DialogTitle>
                    <DialogContent>
                        {erroCriacao && <Alert severity="error" sx={{ mb: 2 }}>{erroCriacao}</Alert>}

                        <Stack direction="column" sx={{ mb: 2, mt: 1 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Data:</Typography>
                            <CustomInput type="date" onChange={(e: any) => setData(e.target.value)} />
                        </Stack>

                        <Stack direction="column" sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Status:</Typography>
                            <SessaoStatusSelect onChange={setStatus} status={status} />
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

                {/* Dialog de editar sessão */}
                <Dialog open={Boolean(sessaoEdicao)} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>Editar sessão</DialogTitle>
                    <DialogContent>
                        {erroEdicao && <Alert severity="error" sx={{ mb: 2 }}>{erroEdicao}</Alert>}

                        <Stack direction="column" sx={{ mb: 2, mt: 1 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Data:</Typography>
                            <CustomInput type="date" value={data} onChange={(e: any) => setData(e.target.value)} />
                        </Stack>

                        <Stack direction="column" sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary", mb: 0.5 }}>Status:</Typography>
                            <SessaoStatusSelect onChange={setStatus} status={status} />
                        </Stack>

                        <Stack direction="column" sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Observação Geral:</Typography>
                            <CustomInput type="text" value={observacaoGeral} onChange={(e: any) => setObservacaoGeral(e.target.value)} />
                        </Stack>

                        <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 2, gap: 1 }}>
                            <Button onClick={handleCloseDialog}>Cancelar</Button>
                            <Button onClick={handleEditarSessao} color="primary" variant="contained">
                                {criando ? 'Salvando...' : 'Salvar'}
                            </Button>
                        </Stack>
                    </DialogContent>
                </Dialog>

            </Stack>
        </Box>
    );
}