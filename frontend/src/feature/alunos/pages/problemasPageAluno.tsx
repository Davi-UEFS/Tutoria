import { useMemo } from "react";
// O Header antigo foi removido
import { Box, Typography, Stack, CircularProgress } from "@mui/material";
import { useNavigate, useParams } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { ProblemaCard } from "../../problemas/components/ProblemaCard.tsx";
import { useBuscarTodasSessoesDaTurma } from "../../../shared/hooks/query/useBuscarTodasSessoesDaTurma.ts";
import { useBuscarProblemasDaTurma } from "../../../shared/hooks/query/useBuscarProblemasDaTurma";
import '../../turmas/pages/SalaGeralPage.css'; // Importando estilos das abas
import { TurmaNavegacao } from "../components/TurmaNavegacaoAluno.tsx";

export default function ProblemasPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const currentTurmaId = turmaId;
    const base = `/aluno/turmas/${turmaId}`;

    const { data: problemas, isLoading: carregandoProblemas, error: erroProblemas } = useBuscarProblemasDaTurma(currentTurmaId || '');
    const { data: sessoes, isLoading: carregandoSessoes, error: erroSessoes } = useBuscarTodasSessoesDaTurma(currentTurmaId || '', true);
    const carregando = carregandoProblemas || carregandoSessoes;
    const erro = erroProblemas || erroSessoes;

    const contagemSessoes = useMemo(() => {
        const mapa: Record<string, { concluidas: number, totais: number }> = {};
        if (sessoes) {
            sessoes.forEach(s => {
                const problemaId = s.problemaId;
                if (!mapa[problemaId]) {
                    mapa[problemaId] = { concluidas: 0, totais: 0 };
                }
                mapa[problemaId].totais++;
                if (s.status === 'CONCLUIDA') {
                    mapa[problemaId].concluidas++;
                }
            });
        }

        return mapa;
    }, [sessoes]);

    const handleViewDetails = (id: string) => {
        navigate(`${base}/problemas/${id}`);
    }

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <TurmaNavegacao turmaId={turmaId} />

                {/* Container centralizado para a lista de problemas */}
                <Stack sx={{ maxWidth: "1100px", margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

                    <Stack direction="row" sx={{ justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "var(--tutoria-texto, #000)" }}>
                            Todos os problemas
                        </Typography>
                    </Stack>

                    {/* Renderiza a lista de problemas */}
                    <Stack spacing={2} sx={{ width: "100%", justifyContent: "center", alignItems: "center" }}>
                        {carregando ? (
                            <Box sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%" }}>
                                <CircularProgress size={30} sx={{ color: "var(--tutoria-texto-secundario, #7c8a9c)" }} />
                            </Box>
                        ) : erro ? (
                            <Typography sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%", fontFamily: "'Poppins', sans-serif" }}>
                                Ocorreu um erro ao carregar os problemas: {erro.message}
                            </Typography>
                        ) : problemas?.length === 0 ? (
                            <Typography sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%", fontFamily: "'Poppins', sans-serif" }}>
                                Nenhum problema encontrado.
                            </Typography>
                        ) : (
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: {xs: '1fr', md: 'repeat(2, 1fr)'},
                                gap: 2,
                                width: "100%",
                                justifyItems: "center",
                                justifyContent: "stretch"
                            }}>
                                {problemas?.map((problema) => {
                                    const contagem = contagemSessoes[problema.id] || {concluidas: 0, totais: 0};
                                    return (
                                        <ProblemaCard
                                            key={problema.id}
                                            problema={problema}
                                            sessoesConcluidas={contagem.concluidas}
                                            sessoesTotais={contagem.totais}
                                            onDetails={handleViewDetails}
                                        />
                                    );
                                })}
                            </Box>
                        )}
                    </Stack>
                </Stack>
            </div>
        </div>
    );
}
