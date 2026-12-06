import { useState, useEffect } from "react";
import {
    Alert, Box, Button, Typography, Dialog, DialogActions, DialogContent, DialogTitle, DialogContentText,
    Stack, CircularProgress, Select, MenuItem, Avatar, Chip, Paper, Divider, Collapse
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SessaoCard } from '../../../shared/components/SessaoCard';
import { CamposSessao } from "../components/CamposSessao";

import type { Sessao } from "../../../shared/services/sessaoService";
import type { ItemChamadaResponse } from "../../../shared/services/chamadaService";
import type { CriterioConfigurado } from "../../../shared/services/turmaService";

// Hooks do TanStack Query
import { useBuscarTurmaPorId } from "../../../shared/hooks/query/useBuscarTurmaPorId";
import { useBuscarConfiguracaoAvaliacao } from "../../../shared/hooks/query/useBuscarConfiguracaoAvaliacao";
import { useBuscarProblemasDaTurma } from "../../../shared/hooks/query/useBuscarProblemasDaTurma";
import { useBuscarSessoesDaTurma } from "../../../shared/hooks/query/useBuscarSessoesDaTurma";
import { useBuscarSessoesDoProblema } from "../../../shared/hooks/query/useBuscarSessoesDoProblema";
import { useBuscarTodasSessoesDaTurma } from "../../../shared/hooks/query/useBuscarTodasSessoesDaTurma";
import { useBuscarChamada } from "../../../shared/hooks/query/useBuscarChamada";
import { useBuscarAvaliacaoAluno } from "../../../shared/hooks/query/useBuscarAvaliacaoAluno";
import { obterNumeroSessaoNaTurma } from "../../../shared/utils/numeroSessao";

import { useCriarSessao } from "../../../shared/hooks/create/useCriarSessao";
import { useAtualizarSessao } from "../../../shared/hooks/update/useAtualizarSessao";
import { useArquivarSessao } from "../../../shared/hooks/delete/useArquivarSessao";

import '../../turmas/pages/SalaGeralPage.css';
import { TurmaNavegacao } from "../../turmas/components/TurmaNavegacao";
import { FeedbackSnackbar } from '../../../shared/components/FeedbackSnackbar';
import { rolarParaInicio } from '../../../shared/utils/ui';
import { formatarDataPlanejada, formatarHorarioLocal } from '../../../shared/utils/dataHora';
import PaginationComponent from '../../../shared/components/PaginationComponent';
import { obterNotaDaSessao } from "../../../shared/services/sessaoService";

const formatarNota = (nota: number | null | undefined) => nota == null
    ? "—"
    : nota.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const corDaNota = (nota: number | null | undefined) => {
    if (typeof nota !== 'number' || !Number.isFinite(nota)) {
        return 'var(--tutoria-texto, #0B1C30)';
    }

    return nota >= 7
        ? 'var(--tutoria-texto-sucesso, #15803D)'
        : 'var(--tutoria-texto-aviso, #946200)';
};

interface AvaliacaoParticipanteProps {
    sessaoId: string;
    participante: ItemChamadaResponse;
    criteriosDetalhes: CriterioConfigurado[];
    modeloAvaliacao: Sessao['modeloAvaliacao'];
    detalhesAbertos: boolean;
    onToggleDetalhes: () => void;
}

function AvaliacaoParticipante({
    sessaoId,
    participante,
    criteriosDetalhes,
    modeloAvaliacao,
    detalhesAbertos,
    onToggleDetalhes,
}: AvaliacaoParticipanteProps) {
    const { data: avaliacao, isLoading, isError } = useBuscarAvaliacaoAluno(
        sessaoId,
        participante.alunoId,
        participante.presente,
    );
    const faltaJustificada = !participante.presente && participante.faltaJustificada;
    const notasResumo = avaliacao
        ? [
            { rotulo: modeloAvaliacao === 'DIRETA' ? 'Nota do tutor' : 'Rubricas', valor: avaliacao.notaTutorSessao },
            ...(modeloAvaliacao !== 'DIRETA' &&
                avaliacao.notaComPapel != null &&
                avaliacao.notaComPapel !== avaliacao.notaTutorSessao
                ? [{ rotulo: 'Nota com papel', valor: avaliacao.notaComPapel }]
                : []),
            { rotulo: 'Nota final', valor: avaliacao.notaSessaoFinal },
        ]
        : [];
    const estadoPresenca = participante.presente
        ? { texto: 'Presente', cor: 'var(--tutoria-texto-sucesso, #15803D)', fundo: 'var(--tutoria-fundo-sucesso, #DCFCE7)' }
        : faltaJustificada
            ? { texto: 'Falta justificada', cor: 'var(--tutoria-texto-aviso, #946200)', fundo: 'var(--tutoria-fundo-aviso, #FEF3C7)' }
            : { texto: 'Ausente', cor: 'var(--tutoria-texto-erro, #B91C1C)', fundo: 'var(--tutoria-fundo-erro, #FEE2E2)' };

    return (
        <Paper
            elevation={0}
            sx={{
                p: { xs: 1.25, sm: 1.5 },
                borderRadius: '12px',
                border: '1px solid var(--tutoria-borda, #E0E0E0)',
                backgroundColor: participante.presente ? 'var(--tutoria-painel, #FFFFFF)' : 'var(--tutoria-superficie-sutil, #F8FAFC)',
            }}
        >
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} spacing={1}>
                <Stack direction="row" spacing={1.25} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
                    <Avatar
                        src={participante.fotoPerfilUrl ?? undefined}
                        alt={participante.nome}
                        sx={{ width: 42, height: 42, flexShrink: 0 }}
                    >
                        {participante.nome.charAt(0)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, color: participante.presente ? 'var(--tutoria-texto, #1B2A4A)' : 'var(--tutoria-texto-secundario, #64748B)' }}>
                            {participante.nome}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {participante.papelNome ?? 'Sem papel atribuído'}
                        </Typography>
                    </Box>
                </Stack>

                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                        alignItems: 'center',
                        columnGap: 0.5,
                        width: { xs: '100%', sm: '50%' },
                    }}
                >
                    <Chip
                        size="small"
                        label={estadoPresenca.texto}
                        sx={{
                            justifySelf: 'start',
                            maxWidth: '100%',
                            backgroundColor: estadoPresenca.fundo,
                            color: estadoPresenca.cor,
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 700,
                        }}
                    />
                    <Box
                        sx={{
                            minWidth: participante.presente ? 76 : 0,
                            justifySelf: 'center',
                            textAlign: 'center',
                            ...(participante.presente && {
                                px: 1,
                                py: 0.5,
                                borderRadius: 1.5,
                                backgroundColor: 'var(--tutoria-fundo-info, #EFF9FF)',
                                border: '1px solid var(--tutoria-borda-info, #D7EFFF)',
                            }),
                        }}
                    >
                        {participante.presente && (
                            <>
                                <Typography variant="caption" color="text.secondary" display="block">
                                    Nota final
                                </Typography>
                                <Typography sx={{ fontSize: 18, lineHeight: 1.2, fontWeight: 700, color: corDaNota(avaliacao?.notaSessaoFinal) }}>
                                    {isLoading ? '…' : isError ? '—' : formatarNota(avaliacao?.notaSessaoFinal)}
                                    {!isLoading && !isError && avaliacao?.notaSessaoFinal != null && (
                                        <Box component="span" sx={{ ml: 0.25, fontSize: 13, fontWeight: 500, color: 'var(--tutoria-texto-secundario, #3F4850)' }}>
                                            /10
                                        </Box>
                                    )}
                                </Typography>
                            </>
                        )}
                    </Box>
                    <Button
                        size="small"
                        onClick={onToggleDetalhes}
                        aria-expanded={detalhesAbertos}
                        aria-controls={`detalhes-participante-${sessaoId}-${participante.alunoId}`}
                        endIcon={detalhesAbertos ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
                        sx={{
                            justifySelf: 'end',
                            minWidth: 'auto',
                            px: 0.75,
                            whiteSpace: 'nowrap',
                            textTransform: 'none',
                            fontWeight: 700,
                        }}
                    >
                        {detalhesAbertos ? 'Ocultar' : 'Detalhes'}
                    </Button>
                </Box>
            </Stack>

            <Collapse
                in={detalhesAbertos}
                timeout="auto"
                unmountOnExit
                id={`detalhes-participante-${sessaoId}-${participante.alunoId}`}
            >
                <Divider sx={{ my: 1.25 }} />
                <Stack spacing={1.25}>
                    <Box>
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                            Observações
                        </Typography>
                        <Typography variant="body2">
                            {participante.observacaoIndividual?.trim() || 'Nenhuma observação registrada.'}
                        </Typography>
                    </Box>

                    {!participante.presente ? (
                        <Typography variant="body2" color="text.secondary">
                            {faltaJustificada
                                ? 'A falta foi justificada; não há avaliação individual nesta sessão.'
                                : 'Aluno ausente; não há avaliação individual nesta sessão.'}
                        </Typography>
                    ) : isLoading ? (
                        <Typography variant="body2" color="text.secondary">
                            Carregando avaliação...
                        </Typography>
                    ) : isError ? (
                        <Typography variant="body2" color="error">
                            Não foi possível carregar a avaliação.
                        </Typography>
                    ) : !avaliacao || (
                        modeloAvaliacao === 'DIRETA'
                            ? avaliacao.notaTutorSessao == null
                            : avaliacao.itens.length === 0
                    ) ? (
                        <Typography variant="body2" color="text.secondary">
                            Avaliação ainda não registrada.
                        </Typography>
                    ) : (
                        <>
                            <Box
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: `repeat(${notasResumo.length}, minmax(0, 1fr))` },
                                    gap: 1,
                                    p: 1.25,
                                    borderRadius: 2,
                                    backgroundColor: 'var(--tutoria-superficie-sutil, #F2F2F2)',
                                }}
                            >
                                {notasResumo.map(nota => (
                                    <Box key={nota.rotulo}>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                            {nota.rotulo}
                                        </Typography>
                                        <Typography variant="body2" fontWeight={700} color={corDaNota(nota.valor)}>
                                            {formatarNota(nota.valor)} / 10
                                        </Typography>
                                    </Box>
                                ))}
                            </Box>

                            {modeloAvaliacao !== 'DIRETA' && (
                                <Box>
                                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                                        Critérios avaliados
                                    </Typography>
                                    <Stack spacing={0}>
                                        {avaliacao.itens.map(item => (
                                            <Stack
                                                key={item.criterioModeloId}
                                                direction={{ xs: 'column', sm: 'row' }}
                                                justifyContent="space-between"
                                                spacing={{ xs: 0, sm: 1 }}
                                                sx={{
                                                    py: 0.75,
                                                    borderBottom: '1px solid var(--tutoria-borda, #E6E8EB)',
                                                    '&:last-child': { borderBottom: 0 },
                                                }}
                                            >
                                                <Typography variant="body2" fontWeight={600}>
                                                    {criteriosDetalhes.find(
                                                        criterio => criterio.criterioModeloId === item.criterioModeloId
                                                    )?.nome ?? 'Critério'}
                                                </Typography>
                                                <Stack direction="row" spacing={1} alignItems="center">
                                                    <Typography variant="caption" color="text.secondary">
                                                        Nível {item.nivelOrdem} · {item.percentual}%
                                                    </Typography>
                                                    <Typography variant="body2" fontWeight={700} color="primary.main">
                                                        {formatarNota(item.valorCalculado)} pts
                                                    </Typography>
                                                </Stack>
                                            </Stack>
                                        ))}
                                    </Stack>
                                </Box>
                            )}

                            {avaliacao.papelNome && (
                                <Box
                                    sx={{
                                        py: 0.75,
                                        pl: 1.25,
                                        borderLeft: '3px solid var(--tutoria-link, #006194)',
                                        backgroundColor: 'var(--tutoria-superficie-sutil, #F8FAFC)',
                                        borderRadius: '0 8px 8px 0',
                                    }}
                                >
                                    <Typography variant="body2" fontWeight={700} color="var(--tutoria-texto, #0B1C30)">
                                        Avaliação do papel · {avaliacao.papelNome}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {avaliacao.nivelAvaliacaoPapel != null
                                            ? `Nível ${avaliacao.nivelAvaliacaoPapel} · ${avaliacao.percentualAvaliacaoPapel ?? 0}%`
                                            : 'Avaliação não registrada'}
                                        {' · '}Bônus +{formatarNota(avaliacao.bonusPapel)} de {formatarNota(avaliacao.bonusPapelMaximo)}
                                    </Typography>
                                    {avaliacao.descricaoAvaliacaoPapel && (
                                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                                            {avaliacao.descricaoAvaliacaoPapel}
                                        </Typography>
                                    )}
                                </Box>
                            )}
                        </>
                    )}
                </Stack>
            </Collapse>
        </Paper>
    );
}

export default function SessoesPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const [searchParams, setSearchParams] = useSearchParams();
    const currentTurmaId = turmaId || '';

    const [paginaAtual, setPaginaAtual] = useState<number>(0);
    const [tamanhoPagina] = useState<number>(8);
    const [filtroProblema, setFiltroProblema] = useState("");

    // Consultas com TanStack Query
    const { data: turma, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(currentTurmaId);
    const { data: criteriosDetalhes = [] } = useBuscarConfiguracaoAvaliacao(currentTurmaId);
    const { data: problemas = [], isLoading: carregandoProblemas } = useBuscarProblemasDaTurma(currentTurmaId);
    const {
        data: todasSessoes = [],
        isLoading: carregandoTodasSessoes,
        error: erroTodasSessoes,
    } = useBuscarTodasSessoesDaTurma(currentTurmaId);

    const { data: paginaSessoesTurma, isLoading: carregandoSessoesTurma } = useBuscarSessoesDaTurma(currentTurmaId, paginaAtual, tamanhoPagina, undefined, !filtroProblema);
    const { data: paginaSessoesProblema, isLoading: carregandoSessoesProblema } = useBuscarSessoesDoProblema(filtroProblema, paginaAtual, tamanhoPagina, Boolean(filtroProblema));

    const paginaAtiva = filtroProblema ? paginaSessoesProblema : paginaSessoesTurma;
    const sessoes = paginaAtiva?.content || [];
    const totalPaginas = paginaAtiva?.totalPages || 0;
    const carregando = carregandoTurma || carregandoSessoesTurma || carregandoSessoesProblema || carregandoProblemas || carregandoTodasSessoes;
    const acoesDesabilitadas = turma?.ativa !== true;

    const criarSessaoMutation = useCriarSessao();
    const atualizarSessaoMutation = useAtualizarSessao();
    const arquivarSessaoMutation = useArquivarSessao();

    const [sessaoCriacao, setSessaoCriacao] = useState(false);
    const [sessaoEdicao, setSessaoEdicao] = useState<Sessao | null>(null);
    const [sessaoArquivamento, setSessaoArquivamento] = useState<Sessao | null>(null);
    const [sessaoDetalhes, setSessaoDetalhes] = useState<Sessao | null>(null);
    const [detalhesParticipantesAbertos, setDetalhesParticipantesAbertos] = useState<Record<string, boolean>>({});

    const sessaoIdDetalhe = sessaoDetalhes?.id || '';
    const { data: chamadaDetalhes, isLoading: carregandoChamada, error: erroChamada } = useBuscarChamada(sessaoIdDetalhe, Boolean(sessaoIdDetalhe));

    useEffect(() => {
        const sessaoIdSolicitada = searchParams.get('detalhes');
        if (!sessaoIdSolicitada || carregandoTodasSessoes || erroTodasSessoes) return;

        const sessaoSolicitada = todasSessoes.find(sessao => sessao.id === sessaoIdSolicitada);
        if (sessaoSolicitada) {
            setSessaoDetalhes(sessaoSolicitada);
        } else {
            setFeedback('Não foi possível encontrar a sessão solicitada.');
        }

        setSearchParams(params => {
            params.delete('detalhes');
            return params;
        }, { replace: true });
    }, [searchParams, setSearchParams, carregandoTodasSessoes, erroTodasSessoes, todasSessoes]);

    const [notaSessao, setNotaSessao] = useState<number | null>(null);

    const [data, setData] = useState("");
    const [problemaId, setProblemaId] = useState("");
    const [autoavaliacao, setAutoavaliacao] = useState<boolean>(false);
    const [avaliacaoPares, setAvaliacaoPares] = useState<boolean>(false);
    const [modeloAvaliacao, setModeloAvaliacao] = useState<'RUBRICAS' | 'DIRETA'>('RUBRICAS');
    const [salvando, setSalvando] = useState(false);
    const [arquivando, setArquivando] = useState(false);
    const [sucesso, setSucesso] = useState("");
    const [erroFormulario, setErroFormulario] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    useEffect(() => {
        if (!sessaoIdDetalhe || !chamadaDetalhes) return;

        let ativo = true;

        setNotaSessao(null);

        obterNotaDaSessao(sessaoIdDetalhe)
            .then(resp => {
                if (ativo) {
                    setNotaSessao(resp.nota);
                }
            })
            .catch(() => {
                if (ativo) {
                    setFeedback("Erro ao carregar a nota geral da sessão.");
                }
            });

        return () => {
            ativo = false;
        };
    }, [sessaoIdDetalhe, chamadaDetalhes]);

    const abrirCriacao = () => {
        if (acoesDesabilitadas) return;
        setSessaoEdicao(null);
        setData("");
        setProblemaId("");
        setAutoavaliacao(turma?.autoavaliacao ?? false);
        setAvaliacaoPares(turma?.avaliacaoPares ?? false);
        setModeloAvaliacao('RUBRICAS');
        setErroFormulario(null);
        setSessaoCriacao(true);
    };

    const abrirEdicao = (sessao: Sessao) => {
        if (acoesDesabilitadas || sessao.status !== "PLANEJADA") return;
        setSessaoEdicao(sessao);
        setData(sessao.dataPlanejada.slice(0, 10));
        setProblemaId(sessao.problemaId);
        setAutoavaliacao(sessao.autoavaliacao);
        setAvaliacaoPares(sessao.avaliacaoPares);
        setModeloAvaliacao(sessao.modeloAvaliacao ?? 'RUBRICAS');
        setErroFormulario(null);
    };

    const fecharFormulario = () => {
        if (salvando) return;
        setSessaoCriacao(false);
        setSessaoEdicao(null);
        setErroFormulario(null);
    };

    const salvarSessao = async () => {
        if (acoesDesabilitadas) return;
        if (!problemaId || !data) {
            setErroFormulario("Selecione o problema e a data planejada.");
            return;
        }
        const problemaSelecionado = problemas.find(p => p.id === problemaId);
        if (problemaSelecionado) {
            if (data < problemaSelecionado.dataInicio || data > problemaSelecionado.dataFim) {
                setErroFormulario(`A data planejada deve estar dentro do período do problema.`);
                return;
            }
        }

        setSalvando(true);
        setErroFormulario(null);
        try {
            const dados = {
                problema: problemaId,
                dataPlanejada: data,
                status: sessaoEdicao?.status ?? "PLANEJADA",
                autoavaliacao,
                avaliacaoPares,
                modeloAvaliacao
            };
            if (sessaoEdicao) {
                await atualizarSessaoMutation.mutateAsync({ ...dados, sessao: sessaoEdicao.id });
            } else {
                await criarSessaoMutation.mutateAsync(dados);
            }
            setSessaoCriacao(false);
            setSessaoEdicao(null);
            rolarParaInicio();
        } catch (e) {
            const mensagem = e instanceof Error ? e.message : "Erro ao salvar a sessão.";
            setErroFormulario(mensagem);
            setFeedback(mensagem);
        } finally {
            setSalvando(false);
        }
    };

    const confirmarArquivamento = async () => {
        if (!sessaoArquivamento || acoesDesabilitadas) return;
        setArquivando(true);
        try {
            await arquivarSessaoMutation.mutateAsync(sessaoArquivamento.id);
            setSessaoArquivamento(null);
            if (paginaAtual > 0 && sessoes.length === 1) {
                setPaginaAtual(pagina => pagina - 1);
            }
            setSucesso("Sessão arquivada com sucesso.");
            rolarParaInicio();
        } catch (e) {
            const mensagem = e instanceof Error ? e.message : "Erro ao arquivar a sessão.";
            setFeedback(mensagem);
        } finally {
            setArquivando(false);
        }
    };

    const problemaDetalhes = problemas.find(problema => problema.id === sessaoDetalhes?.problemaId);
    const dataPlanejadaDetalhes = sessaoDetalhes?.dataPlanejada
        ? formatarDataPlanejada(sessaoDetalhes.dataPlanejada)
        : null;
    const horarioChamadaDetalhes = formatarHorarioLocal(chamadaDetalhes?.horarioChamadaRealizada);
    const participacoesDetalhes = chamadaDetalhes?.participacoes ?? [];
    const totalPresentesDetalhes = participacoesDetalhes.filter(participacao => participacao.presente).length;
    const totalAusentesDetalhes = participacoesDetalhes.length - totalPresentesDetalhes;
    const statusSessaoDetalhes = sessaoDetalhes?.status ?? '';
    const rotuloStatusDetalhes = ({
        PLANEJADA: 'Planejada',
        EM_ANDAMENTO: 'Em andamento',
        CONCLUIDA: 'Concluída',
        ARQUIVADA: 'Arquivada',
    } as Record<string, string>)[statusSessaoDetalhes] ?? statusSessaoDetalhes;
    const sessaoConcluida = statusSessaoDetalhes === 'CONCLUIDA';

    return (
        <div className="sala">
            <div className="sala__conteudo">
                <TurmaNavegacao turmaId={currentTurmaId} />
                {turma && !turma.ativa && (
                    <Alert severity="info" sx={{ mt: 2 }}>Turma inativa: planejamento e edição de sessões estão desabilitados.</Alert>
                )}

                <Stack sx={{ width: "100%", maxWidth: "1100px", margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>
                    {sessoes.length > 0 && (
                        <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            sx={{
                                borderRadius: "15px",
                                height: "42px",
                                mb: 3,
                                textTransform: "none",
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 500,
                                fontSize: "14px",
                            }}
                            startIcon={<AddIcon />}
                            disabled={acoesDesabilitadas}
                            onClick={abrirCriacao}
                        >
                            Planejar Sessão
                        </Button>
                    )}

                    <Stack direction="row" sx={{ width: "100%", justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "var(--tutoria-texto, #0B1C30)" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>

                    {problemas.length > 0 && (
                        <Select
                            fullWidth displayEmpty value={filtroProblema}
                            onChange={e => { setFiltroProblema(e.target.value); setPaginaAtual(0); }}
                            sx={{ mb: 3, height: "40px", borderRadius: "8px", fontFamily: "'Poppins', sans-serif", fontSize: "14px", color: "var(--tutoria-texto-secundario, #3F4850)", backgroundColor: "var(--tutoria-painel, #fff)" }}
                        >
                            <MenuItem value="">Todos os problemas</MenuItem>
                            {problemas.map(p => <MenuItem key={p.id} value={p.id}>{p.titulo}</MenuItem>)}
                        </Select>
                    )}

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "var(--tutoria-texto-secundario, #7c8a9c)" }} />
                        </Box>
                    ) : erroTodasSessoes || erroTurma ? (
                        <Alert severity="error">
                            {erroTodasSessoes instanceof Error
                                ? erroTodasSessoes.message
                                : erroTurma instanceof Error
                                    ? erroTurma.message
                                    : 'Não foi possível calcular a numeração das sessões.'}
                        </Alert>
                    ) : sessoes.length === 0 ? (
                        <Paper
                            variant="outlined"
                            sx={{ width: '100%', my: 2, p: { xs: 3, sm: 4 }, borderRadius: 3, textAlign: 'center' }}
                        >
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {problemas.length === 0 ? 'Nenhum problema cadastrado' : 'Nenhuma sessão encontrada'}
                            </Typography>
                            <Typography color="text.secondary" sx={{ mt: 0.75, mb: 2 }}>
                                {problemas.length === 0
                                    ? 'Cadastre um problema antes de planejar a primeira sessão.'
                                    : filtroProblema
                                        ? 'Este problema ainda não tem sessões. Planeje a primeira para começar.'
                                        : 'Planeje a primeira sessão para iniciar as atividades da turma.'}
                            </Typography>
                            <Button
                                variant="contained"
                                startIcon={<AddIcon />}
                                disabled={acoesDesabilitadas}
                                onClick={() => problemas.length === 0
                                    ? navigate(`/turmas/${currentTurmaId}/problemas`)
                                    : abrirCriacao()}
                            >
                                {problemas.length === 0 ? 'Criar primeiro problema' : 'Planejar sessão'}
                            </Button>
                        </Paper>
                    ) : (
                        <>
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                                gap: 2,
                                width: "100%",
                                justifyItems: "center"
                            }}>
                                {sessoes.map((sessao) => {
                                    const numero = obterNumeroSessaoNaTurma(todasSessoes, sessao.id);
                                    return (
                                        <SessaoCard
                                            key={sessao.id}
                                            sessao={sessao}
                                            titulo={numero === null ? 'Sessão' : `Sessão ${String(numero).padStart(2, "0")}`}
                                            nomeProblema={problemas.find(p => p.id === sessao.problemaId)?.titulo ?? "Problema"}
                                            mostrarModelo
                                            onEdit={abrirEdicao}
                                            onDelete={setSessaoArquivamento}
                                            onDetails={() => setSessaoDetalhes(sessao)}
                                            acoesDesabilitadas={acoesDesabilitadas}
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

                    <Dialog open={Boolean(sessaoArquivamento)} onClose={() => !arquivando && setSessaoArquivamento(null)} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>
                            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "flex-start", gap: 1.5 }}>
                                <DeleteIcon sx={{ color: "secondary.dark" }} />
                                Arquivar sessão
                            </Stack>
                        </DialogTitle>
                        <DialogContent>
                            <DialogContentText>Tem certeza de que deseja arquivar esta sessão? Ela deixará de aparecer na lista.</DialogContentText>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setSessaoArquivamento(null)} disabled={arquivando}>Cancelar</Button>
                            <Button onClick={confirmarArquivamento} variant="contained" disabled={arquivando || acoesDesabilitadas} sx={{ backgroundColor: "secondary.dark" }}>
                                {arquivando ? "Arquivando..." : "Arquivar"}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog
                        open={Boolean(sessaoDetalhes)}
                        onClose={() => setSessaoDetalhes(null)}
                        fullWidth
                        maxWidth="md"
                        sx={{
                            '& .MuiDialog-paper': {
                                m: { xs: 1, sm: 3 },
                                maxHeight: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 64px)' },
                                borderRadius: '12px',
                            },
                        }}
                    >
                        <DialogTitle sx={{ px: { xs: 2, sm: 2.5 }, pt: 2, pb: 1.25 }}>
                            <Stack spacing={0.75}>
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    justifyContent="space-between"
                                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                                    spacing={0.75}
                                >
                                    <Box minWidth={0}>
                                        <Typography variant="h6" fontWeight={700} color="var(--tutoria-texto, #0B1C30)">
                                            Detalhes da sessão
                                        </Typography>
                                        <Typography variant="body2" color="var(--tutoria-texto-secundario, #3F4850)">
                                            {problemaDetalhes?.titulo ?? 'Sessão da turma'}
                                        </Typography>
                                    </Box>
                                    {rotuloStatusDetalhes && (
                                        <Box
                                            sx={{
                                                px: 1,
                                                py: 0.25,
                                                borderRadius: '9999px',
                                                backgroundColor: sessaoConcluida ? 'var(--tutoria-fundo-info, #DCE9FF)' : 'var(--tutoria-fundo-aviso, #FFDBCA)',
                                            }}
                                        >
                                            <Typography
                                                sx={{
                                                    fontWeight: 700,
                                                    fontSize: '12px',
                                                    color: sessaoConcluida ? 'var(--tutoria-texto-sucesso, #006947)' : 'var(--tutoria-texto-aviso, #341100)',
                                                    letterSpacing: '0.5px',
                                                    textTransform: 'uppercase',
                                                }}
                                            >
                                                {rotuloStatusDetalhes}
                                            </Typography>
                                        </Box>
                                    )}
                                </Stack>
                                <Stack direction="row" alignItems="center" flexWrap="wrap" gap={1.25}>
                                    {dataPlanejadaDetalhes && (
                                        <Stack direction="row" spacing={0.5} alignItems="center">
                                            <CalendarMonthIcon sx={{ fontSize: 16, color: 'var(--tutoria-link, #006194)' }} />
                                            <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)">
                                                {dataPlanejadaDetalhes}
                                            </Typography>
                                        </Stack>
                                    )}
                                    {horarioChamadaDetalhes && (
                                        <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)">
                                            Chamada {horarioChamadaDetalhes}
                                        </Typography>
                                    )}
                                    {sessaoDetalhes?.modeloAvaliacao && (
                                        <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)">
                                            {sessaoDetalhes.modeloAvaliacao === 'DIRETA' ? 'Nota direta' : 'Avaliação por rubricas'}
                                        </Typography>
                                    )}
                                    {sessaoDetalhes?.autoavaliacao && (
                                        <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)">Autoavaliação</Typography>
                                    )}
                                    {sessaoDetalhes?.avaliacaoPares && (
                                        <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)">Avaliação por pares</Typography>
                                    )}
                                </Stack>
                            </Stack>
                        </DialogTitle>
                        <DialogContent dividers sx={{ px: { xs: 2, sm: 2.5 }, py: 1.5 }}>
                            {carregandoChamada ? (
                                <Stack direction="row" justifyContent="center" alignItems="center" spacing={1.5} sx={{ py: 3 }}>
                                    <CircularProgress size={26} />
                                    <Typography>Carregando participantes e notas...</Typography>
                                </Stack>
                            ) : erroChamada ? (
                                <Alert severity="error">Erro ao carregar chamada da sessão.</Alert>
                            ) : chamadaDetalhes ? (
                                <Stack spacing={1.5}>
                                    <Paper
                                        elevation={0}
                                        sx={{ p: 1.25, borderRadius: '12px', backgroundColor: 'var(--tutoria-superficie-sutil, #F2F2F2)' }}
                                    >
                                        <Box
                                            sx={{
                                                display: 'grid',
                                                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                                                gap: 1,
                                            }}
                                        >
                                            <Box>
                                                <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)" display="block">
                                                    Média geral
                                                </Typography>
                                                <Typography variant="subtitle1" fontWeight={700} color={corDaNota(notaSessao)}>
                                                    {formatarNota(notaSessao)} <Box component="span" sx={{ fontSize: 12, fontWeight: 400 }}>/ 10</Box>
                                                </Typography>
                                            </Box>
                                            <Box>
                                                <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)" display="block">
                                                    Presença
                                                </Typography>
                                                <Typography variant="subtitle1" fontWeight={700} color="var(--tutoria-texto, #0B1C30)">
                                                    {totalPresentesDetalhes} de {participacoesDetalhes.length} presentes
                                                </Typography>
                                                <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)">
                                                    {totalAusentesDetalhes} ausentes
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Paper>

                                    <Box component="section" aria-label="Participantes da sessão">
                                        <Stack
                                            direction="row"
                                            justifyContent="space-between"
                                            alignItems="center"
                                            sx={{ mb: 0.75 }}
                                        >
                                            <Typography variant="subtitle1" fontWeight={700} color="var(--tutoria-texto, #0B1C30)">
                                                Participantes
                                            </Typography>
                                            <Typography variant="caption" color="var(--tutoria-texto-secundario, #3F4850)">
                                                {participacoesDetalhes.length} alunos
                                            </Typography>
                                        </Stack>
                                        <Stack spacing={1}>
                                            {sessaoDetalhes && participacoesDetalhes.map(participacao => {
                                                const chaveDetalhe = `${sessaoDetalhes.id}-${participacao.alunoId}`;
                                                return (
                                                    <AvaliacaoParticipante
                                                        key={participacao.alunoId}
                                                        sessaoId={sessaoDetalhes.id}
                                                        participante={participacao}
                                                        criteriosDetalhes={criteriosDetalhes}
                                                        modeloAvaliacao={sessaoDetalhes.modeloAvaliacao}
                                                        detalhesAbertos={Boolean(detalhesParticipantesAbertos[chaveDetalhe])}
                                                        onToggleDetalhes={() => setDetalhesParticipantesAbertos(atual => ({
                                                            ...atual,
                                                            [chaveDetalhe]: !atual[chaveDetalhe],
                                                        }))}
                                                    />
                                                );
                                            })}
                                        </Stack>
                                    </Box>
                                </Stack>
                            ) : null}
                        </DialogContent>
                        <DialogActions>
                            <Button
                                variant="contained"
                                disabled={acoesDesabilitadas}
                                onClick={() => {
                                    if (!sessaoDetalhes || !currentTurmaId) return;
                                    const sessaoId = sessaoDetalhes.id;
                                    setSessaoDetalhes(null);
                                    navigate(`/turmas/${currentTurmaId}/sessoes/${sessaoId}/chamada`);
                                }}
                            >
                                Editar avaliação
                            </Button>
                            <Button onClick={() => setSessaoDetalhes(null)}>Fechar</Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog open={Boolean(sessaoCriacao || sessaoEdicao)} onClose={fecharFormulario} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>
                            {sessaoEdicao ? "Editar sessão" : "Planejar sessão"}
                        </DialogTitle>
                        <DialogContent>
                            {erroFormulario && <Alert severity="error" sx={{ mb: 2 }}>{erroFormulario}</Alert>}

                            <CamposSessao problemas={problemas} problemaId={problemaId} setProblemaId={setProblemaId}
                                data={data} setData={setData} autoavaliacao={autoavaliacao} setAutoavaliacao={setAutoavaliacao}
                                avaliacaoPares={avaliacaoPares} setAvaliacaoPares={setAvaliacaoPares}
                                modeloAvaliacao={modeloAvaliacao} setModeloAvaliacao={setModeloAvaliacao} />
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={fecharFormulario} disabled={salvando}>Cancelar</Button>
                            <Button onClick={salvarSessao} color="primary" variant="contained" disabled={salvando || acoesDesabilitadas}>
                                {salvando ? "Salvando..." : "Salvar"}
                            </Button>
                        </DialogActions>
                    </Dialog>

                    <Dialog open={Boolean(sucesso)} onClose={() => setSucesso("")} fullWidth maxWidth="xs">
                        <DialogTitle sx={{ fontWeight: "bold" }}>Sucesso</DialogTitle>
                        <DialogContent><DialogContentText>{sucesso}</DialogContentText></DialogContent>
                        <DialogActions><Button onClick={() => setSucesso("")}>OK</Button></DialogActions>
                    </Dialog>
                    <FeedbackSnackbar message={feedback} onClose={() => setFeedback(null)} />
                </Stack>
            </div>
        </div>
    );
}
