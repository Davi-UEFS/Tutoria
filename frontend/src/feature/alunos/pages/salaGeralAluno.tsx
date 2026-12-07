import { useMemo } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    Grid,
    Stack,
    Typography,
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import { useBuscarProblemasDaTurma } from "../../../shared/hooks/query/useBuscarProblemasDaTurma";
import { useBuscarSessoesDaTurma } from "../../../shared/hooks/query/useBuscarSessoesDaTurma";
import { useSalaGeralAluno } from "../hooks/useSalaGeralAluno.ts";
import { TurmaNavegacao } from "../components/TurmaNavegacaoAluno.tsx";
import { IconGraduationCap } from "../../turmas/components/icons.tsx";
import "../../turmas/pages/SalaGeralPage.css";

function dataLocalISO(): string {
    const hoje = new Date();
    return [
        hoje.getFullYear(),
        String(hoje.getMonth() + 1).padStart(2, "0"),
        String(hoje.getDate()).padStart(2, "0"),
    ].join("-");
}

function formatarData(data: string): string {
    const dataSemHora = data.slice(0, 10);
    const dataLocal = new Date(`${dataSemHora}T12:00:00`);

    if (Number.isNaN(dataLocal.getTime())) {
        return "Data não informada";
    }

    return dataLocal.toLocaleDateString("pt-BR");
}

function formatarStatusSessao(status: string): string {
    switch (status) {
        case "CONCLUIDA":
            return "Concluída";
        case "PLANEJADA":
            return "Agendada";
        case "CANCELADA":
            return "Cancelada";
        default:
            return status || "Status não informado";
    }
}

interface CartaoResumoProps {
    icone: React.ReactNode;
    titulo: string;
    descricao: string;
    detalhe?: string;
    destino: string;
    acao: string;
    carregando?: boolean;
    erro?: string;
}

function CartaoResumo({
    icone,
    titulo,
    descricao,
    detalhe,
    destino,
    acao,
    carregando = false,
    erro,
}: CartaoResumoProps) {
    return (
        <Card
            elevation={0}
            sx={{
                height: "100%",
                border: "1px solid var(--tutoria-borda, #E2E8F0)",
                borderRadius: 3,
                bgcolor: "var(--tutoria-painel, #FFFFFF)",
            }}
        >
            <CardContent
                sx={{
                    height: "100%",
                    p: { xs: 2.5, sm: 3 },
                    "&:last-child": { pb: { xs: 2.5, sm: 3 } },
                }}
            >
                <Stack spacing={2} sx={{ height: "100%" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                        <Box
                            sx={{
                                display: "grid",
                                placeItems: "center",
                                width: 42,
                                height: 42,
                                flexShrink: 0,
                                borderRadius: 2,
                                bgcolor: "var(--tutoria-fundo-info, #E8F1F8)",
                                color: "var(--tutoria-link, #056AB5)",
                            }}
                        >
                            {icone}
                        </Box>
                        <Typography
                            component="h2"
                            sx={{ color: "var(--tutoria-texto, #1E293B)", fontWeight: 700 }}
                        >
                            {titulo}
                        </Typography>
                    </Box>

                    {carregando ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 48 }}>
                            <CircularProgress size={18} />
                            <Typography variant="body2" color="text.secondary">
                                Carregando...
                            </Typography>
                        </Box>
                    ) : erro ? (
                        <Alert severity="error" sx={{ py: 0 }}>
                            {erro}
                        </Alert>
                    ) : (
                        <Box sx={{ flexGrow: 1 }}>
                            <Typography sx={{ color: "var(--tutoria-texto, #334155)", fontWeight: 600 }}>
                                {descricao}
                            </Typography>
                            {detalhe && (
                                <Typography
                                    variant="body2"
                                    sx={{ mt: 0.75, color: "var(--tutoria-texto-secundario, #64748B)" }}
                                >
                                    {detalhe}
                                </Typography>
                            )}
                        </Box>
                    )}

                    <Button
                        component={RouterLink}
                        to={destino}
                        endIcon={<ArrowForwardRoundedIcon />}
                        sx={{ alignSelf: "flex-start", mt: "auto" }}
                    >
                        {acao}
                    </Button>
                </Stack>
            </CardContent>
        </Card>
    );
}

export default function SalaGeralAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const base = `/aluno/turmas/${turmaId}`;
    const {
        data: dadosSala,
        loading: carregandoTurma,
        erro: erroTurma,
    } = useSalaGeralAluno(turmaId);
    const turma = dadosSala?.turma;
    const {
        data: problemas,
        isLoading: carregandoProblemas,
        error: erroProblemas,
    } = useBuscarProblemasDaTurma(turmaId || "");
    const {
        data: sessoes,
        isLoading: carregandoSessoes,
        error: erroSessoes,
    } = useBuscarSessoesDaTurma(turmaId || "", 0, 1, undefined, Boolean(turmaId), true);

    const problemaAtual = useMemo(() => {
        const hoje = dataLocalISO();
        return problemas?.find(
            (problema) => problema.dataInicio <= hoje && problema.dataFim >= hoje,
        );
    }, [problemas]);

    const sessaoRecente = sessoes?.content[0];
    const erroProblemasMensagem =
        erroProblemas instanceof Error
            ? `Não foi possível carregar os problemas: ${erroProblemas.message}`
            : erroProblemas
                ? "Não foi possível carregar os problemas."
                : undefined;
    const erroSessoesMensagem =
        erroSessoes instanceof Error
            ? `Não foi possível carregar as sessões: ${erroSessoes.message}`
            : erroSessoes
                ? "Não foi possível carregar as sessões."
                : undefined;

    return (
        <div className="sala">
            <div className="sala__conteudo">
                <TurmaNavegacao turmaId={turmaId} />

                {carregandoTurma && (
                    <p className="sala__estado" role="status">
                        Carregando informações da turma...
                    </p>
                )}
                {erroTurma && !carregandoTurma && (
                    <Alert severity="error" sx={{ mt: 3 }}>
                        {erroTurma}
                    </Alert>
                )}

                {turma && !carregandoTurma && (
                    <>
                        <section className="banner" aria-label="Resumo da turma">
                            <div className="banner__turma">
                                <span className="banner__semestre">
                                    Semestre · {turma.semestre}
                                </span>
                                <div className="banner__nome">
                                    <IconGraduationCap width={22} height={22} />
                                    {turma.nome}
                                </div>
                            </div>
                            <div className="banner__direita">
                                <span
                                    className={
                                        turma.ativa
                                            ? "banner__status"
                                            : "banner__status banner__status--inativa"
                                    }
                                >
                                    {turma.ativa ? "Ativa" : "Encerrada"}
                                </span>
                            </div>
                        </section>

                        <Stack
                            spacing={3}
                            sx={{
                                maxWidth: 1100,
                                mx: "auto",
                                mt: { xs: 3, sm: 4 },
                                px: { xs: 1, sm: 2 },
                            }}
                        >
                            <Box>
                                <Typography
                                    component="h2"
                                    variant="h5"
                                    sx={{ color: "var(--tutoria-texto, #0B1C30)", fontWeight: 700 }}
                                >
                                    Visão geral
                                </Typography>
                                <Typography sx={{ mt: 0.5, color: "var(--tutoria-texto-secundario, #64748B)" }}>
                                    Acompanhe o que está acontecendo na sua turma.
                                </Typography>
                            </Box>

                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, md: 4 }}>
                                    <CartaoResumo
                                        icone={<AssignmentOutlinedIcon />}
                                        titulo="Problema atual"
                                        descricao={
                                            carregandoProblemas
                                                ? ""
                                                : erroProblemas
                                                    ? ""
                                                    : problemaAtual?.titulo ??
                                                        "Nenhum problema ativo no momento."
                                        }
                                        detalhe={
                                            problemaAtual
                                                ? `Disponível até ${formatarData(problemaAtual.dataFim)}`
                                                : undefined
                                        }
                                        destino={
                                            problemaAtual
                                                ? `${base}/problemas/${problemaAtual.id}`
                                                : `${base}/problemas`
                                        }
                                        acao="Ver problemas"
                                        carregando={carregandoProblemas}
                                        erro={erroProblemasMensagem}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, md: 4 }}>
                                    <CartaoResumo
                                        icone={<CalendarMonthOutlinedIcon />}
                                        titulo="Sessão mais recente"
                                        descricao={
                                            carregandoSessoes
                                                ? ""
                                                : erroSessoes
                                                    ? ""
                                                    : sessaoRecente
                                                        ? `Sessão ${formatarStatusSessao(sessaoRecente.status).toLowerCase()}`
                                                        : "Nenhuma sessão registrada."
                                        }
                                        detalhe={
                                            sessaoRecente
                                                ? `Data: ${formatarData(sessaoRecente.dataPlanejada)}`
                                                : undefined
                                        }
                                        destino={`${base}/sessoes`}
                                        acao="Ver sessões"
                                        carregando={carregandoSessoes}
                                        erro={erroSessoesMensagem}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, md: 4 }}>
                                    <CartaoResumo
                                        icone={<InsightsOutlinedIcon />}
                                        titulo="Seu desempenho"
                                        descricao="Acompanhe suas notas e frequência."
                                        detalhe="Consulte sua evolução nas turmas."
                                        destino="/aluno/desempenho"
                                        acao="Ver desempenho"
                                    />
                                </Grid>
                            </Grid>

                        </Stack>
                    </>
                )}
            </div>
        </div>
    );
}
