import { useEffect, useState } from "react";
import {
    Alert, Box, Typography, Stack, CircularProgress, Select, MenuItem
} from "@mui/material";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useParams, NavLink } from "react-router-dom";
import { SessaoCard } from "../../problemas/components/SessaoCard";
import { type ProblemaOption } from "../../sessoes/components/ProblemaDropdown";
import {
    type Sessao, listarSessoesPorTurma
} from "../../sessoes/services/sessaoService";
import { buscarProblemasPorTurma } from "../../problemas/services/problemasService";
import { turmaService } from "../../turmas/services/turmaService";
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Turma', caminho: '/integrantes' },
];

export default function SalaSessoesPageAluno() {
    //const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [problemas, setProblemas] = useState<ProblemaOption[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [filtroProblema, setFiltroProblema] = useState("");

    const carregarDados = async () => {
        if (!turmaId) {
            setErro("Turma não informada.");
            setCarregando(false);
            return;
        }
        try {
            const [pagina, dadosProblemas, turmaData] = await Promise.all([
                listarSessoesPorTurma(turmaId),
                buscarProblemasPorTurma(turmaId),
                turmaService.buscarPorId(turmaId)
            ]);

            setSessoes(pagina.content);
            setNomeTurma(turmaData.nome);
            setProblemas(dadosProblemas.map(p => ({
                id: p.id,
                titulo: p.titulo
            })));
        } catch (e) {
            setErro(e instanceof Error ? e.message : "Erro ao carregar as sessões.");
        } finally {
            setCarregando(false);
        }
    };

    useEffect(() => { void carregarDados(); }, [turmaId]);

    const sessoesOrdenadas = sessoes
        .filter(s => !filtroProblema || s.problemaId === filtroProblema)
        .sort((a, b) => a.dataPlanejada.localeCompare(b.dataPlanejada));

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <div className="titulo-linha">
                    <h1 className="titulo-linha__nome">{nomeTurma || "Carregando..."}</h1>
                    <nav className="abas" aria-label="Seções da turma">
                        {ABAS.map((aba) => (
                            <NavLink
                                key={aba.rotulo}
                                to={`${base}${aba.caminho}`}
                                end
                                className={aba.caminho === '/sessoes' ? 'aba aba--ativa' : 'aba'}
                            >
                                {aba.rotulo}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <Stack sx={{ maxWidth: { xs: "450px", md: "900px" }, margin: "0 auto", mt: 4, px: 2, alignItems: "stretch" }}>

                    {erro && <Alert severity="error" sx={{ width: "100%", mb: 2 }} onClose={() => setErro(null)}>{erro}</Alert>}

                    <Stack direction="row" sx={{ width: "100%", justifyContent: "flex-start", alignItems: "center", mb: 2 }}>
                        <CalendarMonthIcon sx={{ mr: 1, color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>
                            Todas as Sessões
                        </Typography>
                    </Stack>

                    <Select
                        fullWidth displayEmpty value={filtroProblema}
                        onChange={e => setFiltroProblema(e.target.value)}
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
                        <Box sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
                            gap: 2,
                            width: "100%",
                            justifyContent: "center"
                        }}>
                            {sessoesOrdenadas.map((sessao, index) => (
                                <SessaoCard
                                    key={sessao.id}
                                    sessao={sessao}
                                    titulo={`Sessão ${String(index + 1).padStart(2, "0")}`}
                                    nomeProblema={problemas.find(p => p.id === sessao.problemaId)?.titulo ?? "Problema"}
                                />
                            ))}
                        </Box>
                    )}
                </Stack>
            </div>
        </div>
    );
}