import React, { useState, useEffect } from "react";
import { useParams, useNavigate, NavLink } from "react-router-dom";
import { Box, Typography, Stack, Button, CircularProgress } from "@mui/material";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";
import { type Problema, buscarProblemaPorId } from "../services/problemasService";
import { SessaoCard } from '../../../shared/components/SessaoCard';
import { type Sessao, listarSessoesPorProblema } from "../../sessoes/services/sessaoService";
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
                    setSessoes(listaSessoes.content);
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
            <div className="sala">
                <div className="sala__conteudo">
                    <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c" }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", mb: 2 }}>
                            Carregando dados do problema...
                        </Typography>
                        <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                    </Box>
                </div>
            </div>
        );
    }

    if (!problema) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Typography sx={{ margin: "48px 0", textAlign: "center", color: "#c0341d", fontWeight: 500, fontFamily: "'Poppins', sans-serif" }}>
                        Problema não encontrado ou ocorreu um erro na requisição.
                    </Typography>
                    <Stack sx={{ alignItems: "center" }}>
                        <Button
                            variant="outlined"
                            startIcon={<ArrowBackIcon />}
                            onClick={() => navigate(-1)}
                            sx={{ textTransform: "none", color: "text.secondary", borderColor: "text.secondary" }}
                        >
                            Voltar
                        </Button>
                    </Stack>
                </div>
            </div>
        );
    }

    const canFeedback = false;

    return (
        <div className="sala">
            <div className="sala__conteudo">

                {/* Header EXATAMENTE igual ao de SalaGeralPage */}
                <div className="titulo-linha">
                    <h1 className="titulo-linha__nome">{nomeTurma || "Carregando..."}</h1>
                    <nav className="abas" aria-label="Seções da turma">
                        {ABAS.map((aba) => (
                            <NavLink
                                key={aba.rotulo}
                                to={`${base}${aba.caminho}`}
                                end
                                className={aba.caminho === '/problemas' ? 'aba aba--ativa' : 'aba'}
                            >
                                {aba.rotulo}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <Stack sx={{ width: "100%", mt: { xs: 2.5, sm: 4 }, alignItems: "stretch" }}>

                    {/* Botão de voltar para a lista de todos os problemas */}
                    <Stack sx={{ width: "100%", alignItems: "flex-start", mb: 2 }}>
                        <Button
                            startIcon={<ArrowBackIcon />}
                            onClick={() => navigate(`${base}/problemas`)}
                            sx={{ textTransform: "none", color: "text.secondary" }}
                        >
                            Voltar para problemas
                        </Button>
                    </Stack>

                    {/* Info Block */}
                    <Stack
                        sx={{
                            width: "100%",
                            backgroundColor: "#FFFFFF",
                            borderRadius: "10px",
                            p: "14px 20px",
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

                        <Typography sx={{ fontWeight: 700, fontSize: "16px", lineHeight: "22px", color: "#000000", textAlign: { xs: "center", sm: "left" } }}>
                            {problema.titulo}
                        </Typography>
                    </Stack>

                    {/* Feedback Section */}
                    <Stack
                        sx={{
                            width: "100%",
                            backgroundColor: "#FFFFFF",
                            borderRadius: "10px",
                            p: "14px 20px",
                            boxSizing: "border-box",
                            mb: 3,
                            border: "1px solid #e0e0e0"
                        }}
                        spacing={"10px"}
                    >
                        <Stack direction="row" spacing={"10px"} sx={{ alignItems: "center" }}>
                            <ChatBubbleOutlineIcon sx={{ fontSize: "20px", color: "primary.main" }} />
                            <Typography sx={{ fontWeight: 700, fontSize: "15px", color: "#000000" }}>
                                Feedback Coletivo
                            </Typography>
                        </Stack>

                        {!canFeedback ? (
                            <Box sx={{ width: "100%", display: "flex", justifyContent: "center" }}>
                                <Typography sx={{ fontStyle: "italic", fontWeight: 500, fontSize: "11px", color: "#000000", lineHeight: "15px", maxWidth: "290px", textAlign: "center" }}>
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

                    <Typography sx={{ width: "100%", fontWeight: 700, fontSize: "16px", color: "#0B1C30", mb: 2, textAlign: { xs: "center", sm: "left" } }}>
                        Sessões Atreladas
                    </Typography>

                    <Box sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))' },
                        gap: 2,
                        width: "100%"
                    }}>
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
                    </Box>
                </Stack>
            </div>
        </div>
    );
};