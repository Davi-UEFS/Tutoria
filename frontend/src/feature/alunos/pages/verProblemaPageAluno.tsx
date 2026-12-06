import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Box, Button, Typography, Stack, CircularProgress } from "@mui/material";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";
import { SessaoCard } from '../../../shared/components/SessaoCard';
import { useBuscarProblemaPorId } from "../../../shared/hooks/query/useBuscarProblemaPorId";
import { useBuscarSessoesDoProblema } from "../../../shared/hooks/query/useBuscarSessoesDoProblema";
import { useBuscarTodasSessoesDaTurma } from "../../../shared/hooks/query/useBuscarTodasSessoesDaTurma";
import { obterNumeroSessaoNaTurma } from "../../../shared/utils/numeroSessao";
import { feedbackColetivoService, type FeedbackColetivo } from "../../../shared/services/feedbackColetivoService";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das Abas
import { TurmaNavegacao } from "../components/TurmaNavegacaoAluno";


export const SalaVerProblemaAluno: React.FC = () => {
    const { turmaId, id } = useParams<{ turmaId: string, id: string }>();
    const navigate = useNavigate();
    const base = `/aluno/turmas/${turmaId}`;

    const { data: problema, isLoading: carregandoProblema, error: erroProblema } = useBuscarProblemaPorId(id || '');
    const { data: sessoes, isLoading: carregandoSessoes, error: erroSessoes } = useBuscarSessoesDoProblema(id || '', 0, 8, true, true);
    const { data: todasSessoes = [], isLoading: carregandoTodasSessoes, error: erroTodasSessoes } = useBuscarTodasSessoesDaTurma(turmaId || '', true);
    const erro = erroProblema || erroSessoes || erroTodasSessoes;
    const [loadingFeedback, setLoadingFeedback] = useState(true);
    const loading = carregandoProblema || carregandoSessoes || carregandoTodasSessoes || loadingFeedback;
    const [feedback, setFeedback] = useState<FeedbackColetivo | null>(null);

    useEffect(() => {
        if (id && turmaId) {
            const carregarDados = async () => {
                try {
                    const feedbackData = await feedbackColetivoService.consultar(id);
                    setFeedback(feedbackData);
                } catch (error) {
                    console.error("Erro ao buscar feedback coletivo: ", error);
                } finally {
                    setLoadingFeedback(false);
                }
            };

            carregarDados();
        }
    }, [id, turmaId]);

    if (loading) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Box sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)" }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", mb: 2 }}>
                            Carregando dados do problema...
                        </Typography>
                        <CircularProgress size={30} sx={{ color: "var(--tutoria-texto-secundario, #7c8a9c)" }} />
                    </Box>
                </div>
            </div>
        );
    }

    if (erro) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Typography sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-erro, #c0341d)", fontWeight: 500, fontFamily: "'Poppins', sans-serif" }}>
                        Erro ao carregar os dados do problema: {erro.message || erro.toString()}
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

    if (!problema) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Typography sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-erro, #c0341d)", fontWeight: 500, fontFamily: "'Poppins', sans-serif" }}>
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

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <TurmaNavegacao turmaId={turmaId} />

                {/* Container centralizado para as informações do problema */}
                <Stack sx={{ maxWidth: "450px", margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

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
                            backgroundColor: "var(--tutoria-painel, #FFFFFF)",
                            borderRadius: "10px",
                            p: "9px 15px",
                            boxSizing: "border-box",
                            mb: 2,
                            border: "1px solid var(--tutoria-borda, #e0e0e0)"
                        }}
                        spacing={"10px"}
                    >
                        <Stack direction="row" sx={{ justifyContent: "flex-end", alignItems: "center" }} spacing={"5px"}>
                            <CalendarMonthIcon sx={{ fontSize: "16px", color: "var(--tutoria-texto, #1E1E1E)" }} />
                            <Typography sx={{ fontSize: "10px", color: "var(--tutoria-texto, #000000)" }}>
                                {problema.dataInicio} a {problema.dataFim}
                            </Typography>
                        </Stack>

                        <Typography sx={{ fontWeight: 700, fontSize: "15px", lineHeight: "22px", color: "var(--tutoria-texto, #000000)", textAlign: "center" }}>
                            {problema.titulo}
                        </Typography>
                    </Stack>

                    {/* Feedback Section */}
                    <Stack
                        sx={{
                            width: "100%",
                            backgroundColor: "var(--tutoria-painel, #FFFFFF)",
                            borderRadius: "10px",
                            p: "10px 15px",
                            boxSizing: "border-box",
                            mb: 3,
                            border: "1px solid var(--tutoria-borda, #e0e0e0)"
                        }}
                        spacing={"10px"}
                    >
                        <Stack direction="row" spacing={"10px"} sx={{ alignItems: "center" }}>
                            <ChatBubbleOutlineIcon sx={{ fontSize: "20px", color: "primary.main" }} />
                            <Typography sx={{ fontWeight: 700, fontSize: "15px", color: "var(--tutoria-texto, #000000)" }}>
                                Feedback Coletivo
                            </Typography>
                        </Stack>

                        {feedback?.texto ? (
                            <Box sx={{ width: "100%", display: "flex", justifyContent: "center" }}>
                                <Typography sx={{ fontStyle: "italic", fontWeight: 500, fontSize: "11px", color: "var(--tutoria-texto, #000000)", lineHeight: "15px", maxWidth: "290px", textAlign: "center" }}>
                                    {feedback.texto}
                                </Typography>
                            </Box>
                        ) : (
                            <Box sx={{ width: "100%", display: "flex", justifyContent: "center" }}>
                                <Typography sx={{ fontStyle: "italic", fontWeight: 500, fontSize: "11px", color: "var(--tutoria-texto, #000000)", lineHeight: "15px", maxWidth: "290px", textAlign: "center" }}>
                                    Feedback coletivo ainda não disponível.
                                </Typography>
                            </Box>
                        )}
                    </Stack>

                    <Typography sx={{ width: "100%", fontWeight: 700, fontSize: "15px", color: "var(--tutoria-texto, #000000)", mb: 2, textAlign: "center" }}>
                        Sessões Atreladas
                    </Typography>

                    <Stack spacing={"10px"} sx={{ width: "100%", alignItems: "stretch" }}>

                        {sessoes?.content.map((sessao) => {
                            const numeroSessao = obterNumeroSessaoNaTurma(todasSessoes, sessao.id);
                            const tituloSessao = numeroSessao === null ? 'Sessão' : `Sessão ${String(numeroSessao).padStart(2, '0')}`;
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
            </div>
        </div>
    );
};
