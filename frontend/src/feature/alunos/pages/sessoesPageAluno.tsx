import { useState, useMemo } from "react";
import { isAxiosError } from "axios";
import {
    Alert, Box, Typography, Stack, CircularProgress, Select, MenuItem
} from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { SessaoCard } from "../../../shared/components/SessaoCard";
import { useBuscarSessoesDaTurma } from "../../../shared/hooks/query/useBuscarSessoesDaTurma";
import { useBuscarSessoesDoProblema } from "../../../shared/hooks/query/useBuscarSessoesDoProblema";
import { useBuscarTodasSessoesDaTurma } from "../../../shared/hooks/query/useBuscarTodasSessoesDaTurma";
import { useBuscarProblemasDaTurma } from "../../../shared/hooks/query/useBuscarProblemasDaTurma";
import { useBuscarTurmaPorId } from "../../../shared/hooks/query/useBuscarTurmaPorId";
import { useBuscarMeuFeedback } from "../../../shared/hooks/query/useBuscarMeuFeedback";
import FeedbackIndividualDialog, { type FeedbackSelecionado } from "../components/FeedbackIndividualDialog";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas
import { TurmaNavegacao } from "../components/TurmaNavegacaoAluno";
import PaginationComponent from '../../../shared/components/PaginationComponent';
import type { Sessao } from "../../../shared/services/sessaoService";
import { obterNumeroSessaoNaTurma } from "../../../shared/utils/numeroSessao";

// Sub-componente para isolar o hook de feedback de cada sessão individualmente de forma reativa
interface SessaoItemProps {
    sessao: Sessao;
    numero: string;
    problemaNome: string;
    nomeTutor: string;
    userId: string;
    onEvaluate?: (sessaoId: string) => void;
    onSelectFeedback: (feedbackInfo: FeedbackSelecionado) => void;
}

function SessaoItem({ sessao, numero, problemaNome, nomeTutor, userId, onEvaluate, onSelectFeedback }: SessaoItemProps) {
    // Cada card gerencia sua própria query de feedback em cache de forma isolada e declarativa
    const concluida = sessao.status === 'CONCLUIDA';
    const {
        data: presenca,
        error: erroFeedback,
    } = useBuscarMeuFeedback(sessao.id, userId, concluida);

    const semParticipacao = isAxiosError(erroFeedback) && erroFeedback.response?.status === 404;
    const temFeedback = Boolean(presenca?.feedbackIndividual?.trim());
    const podeAbrir = concluida && presenca?.presente && temFeedback;

    const card = (
        <SessaoCard
            sessao={sessao}
            titulo={`Sessão ${numero}`}
            nomeProblema={problemaNome}
            resultadoAluno={presenca}
            complementoPresenca={
                presenca?.presente
                    ? temFeedback
                        ? 'Presente · Clique para ver seu feedback'
                        : 'Presente'
                    : 'Ausente'
            }
            onEvaluate={onEvaluate} 
        >
            {semParticipacao && (
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                    Você entrou na turma depois desta sessão, então não há presença nem feedback registrados para você.
                </Typography>
            )}
        </SessaoCard>
    );

    return (
        <Box sx={{ width: '100%' }}>
            {erroFeedback && !semParticipacao && (
                <Typography variant="caption" color="error">Erro ao carregar feedback</Typography>
            )}
            {podeAbrir ? (
                <Box
                    component="button"
                    type="button"
                    onClick={() => onSelectFeedback({
                        sessao,
                        numero,
                        problema: problemaNome,
                        tutorNome: nomeTutor,
                        tutorFotoPerfilUrl: presenca.tutorFotoPerfilUrl,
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
                        '&:focus-visible': { outline: '3px solid var(--tutoria-destaque, #fc5020)', outlineOffset: 2 }
                    }}
                >
                    {card}
                </Box>
            ) : card}
        </Box>
    );
}

export default function SalaSessoesPageAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const base = `/aluno/turmas/${turmaId}`;
    const mensagemAvaliacao = (location.state as { mensagemAvaliacao?: string } | null)?.mensagemAvaliacao;

    // Recupera o ID do usuário logado no localStorage para isolar o cache do hook
    const usuarioId = useMemo(() => {
        try {
            const rawUser = localStorage.getItem('@user');
            if (rawUser) {
                const parsed = JSON.parse(rawUser);
                return parsed.id || '';
            }
        } catch {
            return '';
        }
        return '';
    }, []);

    const { data: turma, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(turmaId || '');
    const { data: problemas, isLoading: carregandoProblemas, error: erroProblemas } = useBuscarProblemasDaTurma(turmaId || '');
    
    const [paginaAtual, setPaginaAtual] = useState(0);
    const [tamanhoPagina] = useState(8);
    const [filtroProblema, setFiltroProblema] = useState("");

    const { data: sessoesTurma, isLoading: carregandoSessoesTurma, error: erroSessoesTurma } = useBuscarSessoesDaTurma(turmaId || '', paginaAtual, tamanhoPagina, undefined, true, true);
    const { data: sessoesProblema, isLoading: carregandoSessoesProblema, error: erroSessoesProblema } = useBuscarSessoesDoProblema(filtroProblema, paginaAtual, tamanhoPagina, Boolean(filtroProblema), true);
    const {
        data: todasSessoes = [],
        isLoading: carregandoTodasSessoes,
        error: erroTodasSessoes,
    } = useBuscarTodasSessoesDaTurma(turmaId || '', true);

    const sessoes = filtroProblema ? sessoesProblema?.content || [] : sessoesTurma?.content || [];
    const totalPaginas = filtroProblema ? sessoesProblema?.totalPages || 0 : sessoesTurma?.totalPages || 0;

    const nomeTutor = turma?.professorNome || 'Tutor(a)';

    const erroObj = erroTurma || erroProblemas || erroSessoesTurma || erroSessoesProblema || erroTodasSessoes;
    const erro = erroObj instanceof Error ? erroObj.message : erroObj ? 'Ocorreu um erro ao carregar os dados.' : null;
    const carregando = carregandoTurma || carregandoProblemas || carregandoSessoesTurma || carregandoSessoesProblema || carregandoTodasSessoes;

    const [feedbackSelecionado, setFeedbackSelecionado] = useState<FeedbackSelecionado | null>(null);

    const handleAvaliar = (sessaoId: string) => {
        navigate(`${base}/sessoes/${sessaoId}/avaliar`);
    }

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <TurmaNavegacao turmaId={turmaId} />

                <Stack sx={{ maxWidth: { xs: "450px", md: "1100px" }, margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

                    {erro && <Alert severity="error" sx={{ width: "100%", mb: 2 }}>{erro}</Alert>}
                    {mensagemAvaliacao && <Alert severity="success" sx={{ width: "100%", mb: 2 }}>{mensagemAvaliacao}</Alert>}

                    <Stack direction="row" sx={{ width: "100%", justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "var(--tutoria-texto, #0B1C30)" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>

                    <Select
                        fullWidth displayEmpty value={filtroProblema}
                        onChange={e => { setFiltroProblema(e.target.value); setPaginaAtual(0); }}
                        sx={{ mb: 3, height: "40px", borderRadius: "8px", fontFamily: "'Poppins', sans-serif", fontSize: "14px", color: "var(--tutoria-texto-secundario, #3F4850)", backgroundColor: "var(--tutoria-painel, #fff)" }}
                    >
                        <MenuItem value="">Todos os problemas</MenuItem>
                        {problemas?.map(p => <MenuItem key={p.id} value={p.id}>{p.titulo}</MenuItem>)}
                    </Select>

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "var(--tutoria-texto-secundario, #7c8a9c)" }} />
                        </Box>
                    ) : sessoes.length === 0 ? (
                        <Typography sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%", fontFamily: "'Poppins', sans-serif" }}>
                            Nenhuma sessão encontrada.
                        </Typography>
                    ) : (
                        <>
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                                gap: 2,
                                width: "100%",
                                justifyContent: "center"
                            }}>
                                {sessoes.map((sessao) => {
                                    const numeroSessao = obterNumeroSessaoNaTurma(todasSessoes, sessao.id);
                                    const numero = numeroSessao === null ? '' : String(numeroSessao).padStart(2, '0');
                                    const problemaNome = problemas?.find(p => p.id === sessao.problemaId)?.titulo ?? 'Problema';

                                    return (
                                        <SessaoItem
                                            key={sessao.id}
                                            sessao={sessao}
                                            numero={numero}
                                            problemaNome={problemaNome}
                                            nomeTutor={nomeTutor}
                                            userId={usuarioId}
                                            onEvaluate={turma?.ativa ? handleAvaliar : undefined}
                                            onSelectFeedback={setFeedbackSelecionado}
                                        />
                                    );
                                })}
                            </Box>
                            <PaginationComponent
                                paginaAtual={paginaAtual}
                                totalPaginas={totalPaginas}
                                onChange={setPaginaAtual} 
                            />
                        </>
                    )}
                </Stack>
                <FeedbackIndividualDialog feedback={feedbackSelecionado} onClose={() => setFeedbackSelecionado(null)} />
            </div>
        </div>
    );
}
