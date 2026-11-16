import { useState, useMemo, useEffect } from "react";
import {
    Alert, Box, Typography, Stack, CircularProgress, Select, MenuItem
} from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useParams, useNavigate } from "react-router-dom";
import { SessaoCard } from "../../../shared/components/SessaoCard";
import { useBuscarSessoesDaTurma } from "../../../shared/hooks/query/useBuscarSessoesDaTurma";
import { useBuscarSessoesDoProblema } from "../../../shared/hooks/query/useBuscarSessoesDoProblema";
import { useBuscarProblemasDaTurma } from "../../../shared/hooks/query/useBuscarProblemasDaTurma";
import { useBuscarTurmaPorId } from "../../../shared/hooks/query/useBuscarTurmaPorId";
import FeedbackIndividualDialog, { type FeedbackSelecionado } from "../components/FeedbackIndividualDialog";
import { buscarMeuFeedback, type MeuFeedbackResponse } from "../../../shared/services/feedbackIndividualService";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas
import { TurmaNavegacao } from "../components/TurmaNavegacaoAluno";
import PaginationComponent from '../../../shared/components/PaginationComponent';

export default function SalaSessoesPageAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const navigate = useNavigate();
    const base = `/aluno/turmas/${turmaId}`;

    const { data: turma, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(turmaId || '');
    const { data: problemas, isLoading: carregandoProblemas, error: erroProblemas } = useBuscarProblemasDaTurma(turmaId || '');
    
    const [paginaAtual, setPaginaAtual] = useState(0);
    const [tamanhoPagina] = useState(8);
    const [filtroProblema, setFiltroProblema] = useState("");

    const { data: sessoesTurma, isLoading: carregandoSessoesTurma, error: erroSessoesTurma } = useBuscarSessoesDaTurma(turmaId || '', paginaAtual, tamanhoPagina);
    const { data: sessoesProblema, isLoading: carregandoSessoesProblema, error: erroSessoesProblema } = useBuscarSessoesDoProblema(filtroProblema, paginaAtual, tamanhoPagina, Boolean(filtroProblema));


    const sessoes = filtroProblema ? sessoesProblema?.content || [] : sessoesTurma?.content || [];
    const totalPaginas = filtroProblema ? sessoesProblema?.totalPages || 0 : sessoesTurma?.totalPages || 0;

    const nomeTutor = turma?.professorNome || 'Tutor(a)';

    const erroObj = erroTurma || erroProblemas || erroSessoesTurma || erroSessoesProblema;
    const erro = erroObj instanceof Error ? erroObj.message : erroObj ? 'Ocorreu um erro ao carregar os dados.' : null;
    const carregando = carregandoTurma || carregandoProblemas || carregandoSessoesTurma || carregandoSessoesProblema;

    const [feedbackSelecionado, setFeedbackSelecionado] = useState<FeedbackSelecionado | null>(null);
    const [feedbacks, setFeedbacks] = useState<Record<string, MeuFeedbackResponse>>({});

    const [erroPresencas, setErroPresencas] = useState(false);

    const concluidas = useMemo(() => sessoes.filter(sessao => sessao.status === 'CONCLUIDA'), [sessoes]);

    useEffect(() => {
        let ativo = true;

        async function buscarFeedbacksDaPagina() {
            if (concluidas.length === 0) {
                setFeedbacks({});
                return;
            }

            const consultas = await Promise.allSettled(
                concluidas.map(async sessao => ({
                    id: sessao.id,
                    feedback: await buscarMeuFeedback(sessao.id),
                }))
            );

            if (!ativo) return;

            setFeedbacks(
                Object.fromEntries(
                    consultas
                        .filter((c): c is PromiseFulfilledResult<{ id: string; feedback: MeuFeedbackResponse }> => c.status === 'fulfilled')
                        .map(c => [c.value.id, c.value.feedback])
                )
            );

            setErroPresencas(consultas.some(c => c.status === 'rejected'));
        }

        void buscarFeedbacksDaPagina();

        return () => {
            ativo = false;
        };
    }, [concluidas]);

    const handleAvaliar = (sessaoId: string) => {
        navigate(`${base}/sessoes/${sessaoId}/avaliar`);
    }

    const sessoesOrdenadas = sessoes;

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <TurmaNavegacao turmaId={turmaId} />

                <Stack sx={{ maxWidth: { xs: "450px", md: "1100px" }, margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

                    {erro && <Alert severity="error" sx={{ width: "100%", mb: 2 }}>{erro}</Alert>}
                    {erroPresencas && (
                        <Alert severity="warning" sx={{ width: "100%", mb: 2 }}>
                            Não foi possível consultar a presença em todas as sessões concluídas.
                        </Alert>
                    )}

                    <Stack direction="row" sx={{ width: "100%", justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>

                    <Select
                        fullWidth displayEmpty value={filtroProblema}
                        onChange={e => { setFiltroProblema(e.target.value); setPaginaAtual(0) }}
                        sx={{ mb: 3, height: "40px", borderRadius: "8px", fontFamily: "'Poppins', sans-serif", fontSize: "14px", color: "#3F4850", backgroundColor: "#fff" }}
                    >
                        <MenuItem value="">Todos os problemas</MenuItem>
                        {problemas?.map(p => <MenuItem key={p.id} value={p.id}>{p.titulo}</MenuItem>)}
                    </Select>

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : sessoesOrdenadas.length === 0 ? (
                        <Typography sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%", fontFamily: "'Poppins', sans-serif" }}>
                            Nenhuma sessão encontrada.
                        </Typography>
                    ) : (
                        <><Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                            gap: 2,
                            width: "100%",
                            justifyContent: "center"
                        }}>
                            {sessoesOrdenadas.map((sessao, index) => {
                                const numero = String(
                                    paginaAtual * tamanhoPagina + index + 1
                                ).padStart(2, '0');
                                const problema = problemas?.find(p => p.id === sessao.problemaId)?.titulo ?? 'Problema';
                                const concluida = sessao.status === 'CONCLUIDA';
                                const presenca = feedbacks[sessao.id];
                                const podeAbrir = concluida && presenca?.presente;
                                const card = (
                                    <SessaoCard
                                        sessao={sessao}
                                        titulo={`Sessão ${numero}`}
                                        nomeProblema={problema}
                                        resultadoAluno={presenca}
                                        complementoPresenca={presenca?.presente
                                            ? 'Presente · Clique para ver seu feedback'
                                            : 'Ausente'}
                                        onEvaluate={handleAvaliar} />
                                );

                                return (
                                    <Box key={sessao.id} sx={{ width: '100%' }}>
                                        {podeAbrir ? (
                                            <Box
                                                component="button"
                                                type="button"
                                                onClick={() => setFeedbackSelecionado({
                                                    sessao,
                                                    numero,
                                                    problema,
                                                    tutorNome: nomeTutor,
                                                    texto: presenca.feedbackIndividual
                                                })}
                                                aria-label={`Ver feedback individual da sessão ${numero}`}
                                                sx={{
                                                    width: '100%',
                                                    p: 0,
                                                    border: 0,
                                                    borderRadius: 2,
                                                    background: 'none',
                                                    textAlign: 'left',
                                                    cursor: 'pointer',
                                                    '&:focus-visible': { outline: '3px solid #fc5020', outlineOffset: 2 }
                                                }}
                                            >
                                                {card}
                                            </Box>
                                        ) : card}
                                    </Box>
                                );
                            })}
                        </Box><PaginationComponent
                                paginaAtual={paginaAtual}
                                totalPaginas={totalPaginas}
                                onChange={setPaginaAtual} /></>
                    )}
                </Stack>
                <FeedbackIndividualDialog feedback={feedbackSelecionado} onClose={() => setFeedbackSelecionado(null)} />
            </div>
        </div>
    );
}
