import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Box, Typography, Stack, IconButton, Button, CircularProgress } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import VerticalLogo from "../../../shared/components/VerticalLogo";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";
import { type Problema, buscarProblemaPorId } from "../services/problemasService";
import { SessaoCard } from "../components/SessaoCard";
import { type Sessao, listarSessoesPorProblema } from "../services/sessaoService";
import { turmaService } from "../services/turmaService";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das Abas

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
    { rotulo: 'Turma', caminho: '/turma' },
];

export const VerProblemaPage: React.FC = () => {
    // Recebendo turmaId da URL
    const { turmaId, id } = useParams<{ turmaId: string, id: string }>();
    const navigate = useNavigate();
    const base = `/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [problema, setProblema] = useState<Problema | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [sessoes, setSessoes] = useState<Sessao[]>([]);

    useEffect(() => {
        if (id && turmaId) {
            const carregarDados = async () => {
                try {
                    const [problemaData, listaSessoes, turmaData] = await Promise.all([
                        buscarProblemaPorId(id),
                        listarSessoesPorProblema(id),
                        turmaService.buscarPorId(turmaId)
                    ]);

                    setProblema(problemaData);
                    setSessoes(listaSessoes);
                    setNomeTurma(turmaData.nome);
                } catch (error) {
                    console.error("Erro ao buscar detalhes", error);
                } finally {
                    setLoading(false);
                }
            };

            carregarDados();
        }
    }, [id, turmaId]);

    if (loading) {
        return (
            <Box sx={{ minHeight: "100vh", backgroundColor: "#FFFFFF", display: "flex", justifyContent: "center", alignItems: "center" }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!problema) {
        return <Typography>Problema não encontrado.</Typography>;
    }

    const canFeedback = false;

    return (
        <Box sx={{ minHeight: "100vh", backgroundColor: "#FFFFFF", fontFamily: "'Poppins', sans-serif" }}>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "1rem 1.25rem",
                    borderBottom: "1px solid #f0f0f0"
                }}
            >
                <VerticalLogo height={28} width={130} />
                <IconButton edge="end">
                    <MenuIcon sx={{ color: "#004d80" }} />
                </IconButton>
            </Box>

            <Stack sx={{ maxWidth: "700px", width: "100%", boxSizing: "border-box", margin: "0 auto", padding: "1rem", alignItems: "stretch" }}>

                {/* Abas Superiores (Mesmo layout da SalaGeralPage e ProblemasPage) */}
                <Box sx={{ width: "100%", mb: 2 }}>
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

                {/* Botão de voltar para a lista de todos os problemas */}
                <Stack sx={{ maxWidth: "450px", width: "100%", margin: "0 auto", alignItems: "flex-start", mb: 2 }}>
                    <Button
                        startIcon={<ArrowBackIcon />}
                        onClick={() => navigate(`${base}/problemas`)}
                        sx={{ textTransform: "none", color: "text.secondary" }}
                    >
                        Voltar para problemas
                    </Button>
                </Stack>

                <Stack sx={{ maxWidth: "450px", width: "100%", boxSizing: "border-box", margin: "0 auto", alignItems: "stretch" }}>

                    {/* Info Block */}
                    <Stack
                        sx={{
                            width: "100%",
                            backgroundColor: "#FFFFFF",
                            borderRadius: "10px",
                            p: "9px 15px",
                            boxSizing: "border-box",
                            mb: 2,
                            border: "1px solid #e0e0e0"
                        }}
                        spacing={"10px"}
                    >
                        <Stack direction="row" sx={{ justifyContent: "flex-end", alignItems: "center" }} spacing={"5px"}>
                            <CalendarMonthIcon sx={{ fontSize: "16px", color: "#1E1E1E" }} />
                            <Typography sx={{ fontSize: "10px", color: "#000000" }}>
                                {problema.dataInicio} a {problema.dataFim}
                            </Typography>
                        </Stack>

                        <Typography sx={{ fontWeight: 700, fontSize: "15px", lineHeight: "22px", color: "#000000", textAlign: "center" }}>
                            {problema.titulo}
                        </Typography>
                    </Stack>

                    {/* Feedback Section */}
                    <Stack
                        sx={{
                            width: "100%",
                            backgroundColor: "#FFFFFF",
                            borderRadius: "10px",
                            p: "10px 15px",
                            boxSizing: "border-box",
                            mb: 3,
                            border: "1px solid #e0e0e0"
                        }}
                        spacing={"10px"}
                    >
                        <Stack direction="row" spacing={"10px"} sx={{ alignItems: "center" }}>
                            <ChatBubbleOutlineIcon sx={{ fontSize: "20px", color: "#primary.main" }} />
                            <Typography sx={{ fontWeight: 700, fontSize: "15px", color: "#000000" }}>
                                Feedback Coletivo
                            </Typography>
                        </Stack>

                        {!canFeedback ? (
                            <Box sx={{ width: "100%", display: "flex", justifyContent: "center" }}>
                                <Typography sx={{ fontStyle: "italic", fontWeight: 500, fontSize: "11px", color: "#000000", lineHeight: "15px", maxWidth: "290px" }}>
                                    Não é possível realizar o feedback. Conclua todas as sessões primeiro.
                                </Typography>
                            </Box>
                        ) : (
                            <Button
                                variant="outlined"
                                sx={{
                                    width: "100%",
                                    height: "36px",
                                    borderRadius: "15px",
                                    border: "1px dashed #818181",
                                    color: "#818181",
                                    textTransform: "none",
                                    fontWeight: 500,
                                    fontSize: "14px"
                                }}
                            >
                                Realizar feedback
                            </Button>
                        )}
                    </Stack>

                    <Typography sx={{ width: "100%", fontWeight: 700, fontSize: "15px", color: "#000000", mb: 2, textAlign: "center" }}>
                        Sessões Atreladas
                    </Typography>

                    <Stack spacing={"10px"} sx={{ width: "100%", alignItems: "center" }}>
                        {sessoes.map((sessao, index) => {
                            const tituloSessao = `Sessão ${(index + 1).toString().padStart(2, '0')}`;
                            return (
                                <SessaoCard
                                    key={sessao.id}
                                    sessao={sessao}
                                    titulo={tituloSessao}
                                    nomeProblema={problema.titulo}
                                />
                            );
                        })}
                    </Stack>
                </Stack>
            </Stack>
        </Box>
    );
};