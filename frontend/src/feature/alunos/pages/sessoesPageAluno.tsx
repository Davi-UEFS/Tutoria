import { useEffect, useState } from "react";
import {
    Alert, Box, Typography, Stack, CircularProgress, Select, MenuItem
} from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useParams, useNavigate} from "react-router-dom";
import { SessaoCard } from "../../../shared/components/SessaoCard";
import { type ProblemaOption } from "../../sessoes/components/ProblemaDropdown";
import {
    type Sessao, listarSessoesPorTurma, listarSessoesPorProblema
} from "../../../shared/services/sessaoService";
import { buscarProblemasPorTurma } from "../../../shared/services/problemasService";
import { turmaService } from "../../../shared/services/turmaService";
import FeedbackIndividualDialog, { type FeedbackSelecionado } from "../components/FeedbackIndividualDialog";
import { buscarMeuFeedback, type MeuFeedbackResponse } from "../../../shared/services/feedbackIndividualService";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas
import { TurmaNavegacao } from "../components/TurmaNavegacaoAluno";
import PaginationComponent from '../../../shared/components/PaginationComponent';

export default function SalaSessoesPageAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const navigate = useNavigate();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [nomeTutor, setNomeTutor] = useState<string>('Tutor(a)');
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [problemas, setProblemas] = useState<ProblemaOption[]>([]);
    const [feedbacks, setFeedbacks] = useState<Record<string, MeuFeedbackResponse>>({});
    const [feedbackSelecionado, setFeedbackSelecionado] = useState<FeedbackSelecionado | null>(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [erroPresencas, setErroPresencas] = useState(false);
    const [filtroProblema, setFiltroProblema] = useState("");

    const [paginaAtual, setPaginaAtual] = useState(0);
    const [tamanhoPagina] = useState(8);
    const [totalPaginas, setTotalPaginas] = useState(0);

    const carregarDados = async () => {
        if (!turmaId) {
            setErro("Turma não informada.");
            setCarregando(false);
            return;
        }

        try {
            const [pagina, dadosProblemas, turmaData] = await Promise.all([
                filtroProblema
                    ? listarSessoesPorProblema(
                        filtroProblema,
                        paginaAtual,
                        tamanhoPagina
                    )
                    : listarSessoesPorTurma(
                        turmaId,
                        paginaAtual,
                        tamanhoPagina
                    ),
                buscarProblemasPorTurma(turmaId),
                turmaService.buscarPorId(turmaId)
            ]);

            setSessoes(pagina.content);
            setTotalPaginas(pagina.totalPages);

            setNomeTurma(turmaData.nome);
            setNomeTutor(turmaData.professorNome || 'Tutor(a)');

            setProblemas(
                dadosProblemas.map(p => ({
                    id: p.id,
                    titulo: p.titulo
                }))
            );

            const concluidas = pagina.content.filter(
                sessao => sessao.status === 'CONCLUIDA'
            );

            const consultas = await Promise.allSettled(
                concluidas.map(async sessao => ({
                    id: sessao.id,
                    feedback: await buscarMeuFeedback(sessao.id),
                }))
            );

            setFeedbacks(
                Object.fromEntries(
                    consultas
                        .filter(
                            (
                                consulta
                            ): consulta is PromiseFulfilledResult<{
                                id: string;
                                feedback: MeuFeedbackResponse;
                            }> => consulta.status === 'fulfilled'
                        )
                        .map(consulta => [
                            consulta.value.id,
                            consulta.value.feedback
                        ])
                )
            );

            setErroPresencas(
                consultas.some(consulta => consulta.status === 'rejected')
            );
        } catch (e) {
            setErro(
                e instanceof Error
                    ? e.message
                    : "Erro ao carregar as sessões."
            );
        } finally {
            setCarregando(false);
        }
    };

    const handleAvaliar = (sessaoId : string) => {
        navigate(`${base}/sessoes/${sessaoId}/avaliar`);
    }

    useEffect(() => { void carregarDados(); }, [turmaId, paginaAtual, tamanhoPagina, filtroProblema]);

    const sessoesOrdenadas = sessoes;

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <TurmaNavegacao turmaId={turmaId} nomeTurma={nomeTurma}/>

                <Stack sx={{ maxWidth: { xs: "450px", md: "1100px" }, margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

                    {erro && <Alert severity="error" sx={{ width: "100%", mb: 2 }} onClose={() => setErro(null)}>{erro}</Alert>}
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
                        onChange={e => {setFiltroProblema(e.target.value); setPaginaAtual(0)}}
                        sx={{ mb: 3, height: "40px", borderRadius: "8px", fontFamily: "'Poppins', sans-serif", fontSize: "14px", color: "#3F4850", backgroundColor: "#fff" }}
                    >
                        <MenuItem value="">Todos os problemas</MenuItem>
                        {problemas.map(p => <MenuItem key={p.id} value={p.id}>{p.titulo}</MenuItem>)}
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
                            gridTemplateColumns: {xs: '1fr', md: 'repeat(2, 1fr)'},
                            gap: 2,
                            width: "100%",
                            justifyContent: "center"
                        }}>
                            {sessoesOrdenadas.map((sessao, index) => {
                                const numero = String(
                                    paginaAtual * tamanhoPagina + index + 1
                                ).padStart(2, '0');
                                const problema = problemas.find(p => p.id === sessao.problemaId)?.titulo ?? 'Problema';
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
                                        onEvaluate={handleAvaliar}/>
                                );

                                return (
                                    <Box key={sessao.id} sx={{width: '100%'}}>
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
                                                    '&:focus-visible': {outline: '3px solid #fc5020', outlineOffset: 2}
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
                            onChange={setPaginaAtual}/></>
                    )}
                </Stack>
                <FeedbackIndividualDialog feedback={feedbackSelecionado} onClose={() => setFeedbackSelecionado(null)} />
            </div>
        </div>
    );
}
