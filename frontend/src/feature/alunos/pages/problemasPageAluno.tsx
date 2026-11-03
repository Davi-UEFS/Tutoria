import { useState, useEffect } from "react";
// O Header antigo foi removido
import { Box, Typography, Stack, CircularProgress } from "@mui/material";
import { useNavigate, useParams, NavLink } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { ProblemaCard } from "../../problemas/components/ProblemaCard.tsx";
import { type Problema, buscarProblemasPorTurma } from "../../problemas/services/problemasService";
import { turmaService } from "../../problemas/services/turmaService";
import { listarSessoesPorProblema, type Sessao } from "../../problemas/services/sessaoService";
import '../../turmas/pages/SalaGeralPage.css'; // Importando estilos das abas

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Turma', caminho: '/integrantes' },
];

export default function ProblemasPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const currentTurmaId = turmaId;
    const base = `/aluno/turmas/${turmaId}`;

    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [carregando, setCarregando] = useState<boolean>(true);

    const [nomeTurma, setNomeTurma] = useState<string>('');

    const [contagemSessoes, setContagemSessoes] = useState<Record<string, { concluidas: number, totais: number }>>({});

    const handleViewDetails = (id: string) => {
        // Agora navegando com o turmaId na URL
        navigate(`${base}/problemas/${id}`);
    }

    useEffect(() => {
        const carregarDados = async () => {
            if (!currentTurmaId) {
                setCarregando(false);
                return;
            }
            try {
                const [dadosProblemas, dadosTurma] = await Promise.all([
                    buscarProblemasPorTurma(currentTurmaId),
                    turmaService.buscarPorId(currentTurmaId)
                ]);

                setProblemas(dadosProblemas);
                setNomeTurma(dadosTurma.nome);

                const sessoesPromises = dadosProblemas.map(async (p) => {
                    const sessoes = await listarSessoesPorProblema(p.id);
                    const arraySessoes = Array.isArray(sessoes) ? sessoes : (sessoes as any).content || [];
                    const concluidas = arraySessoes.filter((s: Sessao) => s.status === 'CONCLUIDA').length;
                    return { problemaId: p.id, totais: arraySessoes.length, concluidas };
                });

                const resultadosSessoes = await Promise.all(sessoesPromises);

                const mapaContagem: Record<string, { concluidas: number, totais: number }> = {};
                resultadosSessoes.forEach(res => {
                    mapaContagem[res.problemaId] = { concluidas: res.concluidas, totais: res.totais };
                });
                setContagemSessoes(mapaContagem);

            } catch (error) {
                console.error("Erro ao carregar os dados", error);
            } finally {
                setCarregando(false);
            }
        };
        carregarDados();
    }, [currentTurmaId]);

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

                    <Stack direction="row" sx={{ justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "black" }}>
                            Todos os problemas
                        </Typography>
                    </Stack>

                    {/* Renderiza a lista de problemas */}
                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : problemas.length === 0 ? (
                        <Typography sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%", fontFamily: "'Poppins', sans-serif" }}>
                            Nenhum problema encontrado.
                        </Typography>
                    ) : (
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))' },
                            gap: 2,
                            width: "100%"
                        }}>
                            {problemas.map((problema) => {
                                const contagem = contagemSessoes[problema.id] || { concluidas: 0, totais: 0 };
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
            </div>
        </div>
    );
}