import /*React,*/ { useState, useEffect, useMemo } from 'react';
import {
    Box,
    Typography,
    Slider,
    Button,
    Avatar,
    Stack,
    //Alert,
    //IconButton,
    CircularProgress
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { type Problema, type Sessao } from '../../problemas/services/sessaoService';
import { buscarProblemaPorId } from '../../sessoes/services/problemaService';
import { buscarSessao, listarSessoesPorProblema } from '../../sessoes/services/sessaoService';
import { buscarTurma } from '../../turmas/services/salaGeralService';
import { turmaService } from '../../sessoes/services/turmaService';
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das Abas

interface IntegrationUser {
    id: string;
    nome: string;
    funcao: string;
    fotoUrl?: string;
    isSelf?: boolean;
    nota: number;
}

interface Aluno {
    id: string;
    nome: string;
    fotoPerfilUrl: string;
}

// a427cce8-6458-41dd-9bc5-313df064d231
// 828692f9-4f58-498c-a39e-fa7874279d4b

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Turma', caminho: '/integrantes' },
];

export default function AutoavaliacaoPage() {
    // Recebendo turmaId da URL
    const { turmaId, sessaoId } = useParams<{ turmaId: string, sessaoId: string }>();
    const navigate = useNavigate();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [problema, setProblema] = useState<Problema | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [sessao, setSessao] = useState<Sessao>();
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [alunos, setAlunos] = useState<Aluno[]>([]);

    const [fazAuto, setFazAuto] = useState<Boolean>(false);
    const [fazPares, setFazPares] = useState<Boolean>(false);

    useEffect(() => {
        if (turmaId && sessaoId) {
            const carregarDados = async () => {
                try {
                    const [turmaData, sessaoData, turmaAlunos] = await Promise.all([
                        buscarTurma(turmaId),
                        buscarSessao(sessaoId),
                        turmaService.listarAlunosDaTurma(turmaId)
                    ]);

                    setSessao(sessaoData);
                    setNomeTurma(turmaData.nome);
                    setAlunos(turmaAlunos);

                    const problemaData = await buscarProblemaPorId(sessaoData.problemaId);
                    setProblema(problemaData);
                    const problemaSessoes = await listarSessoesPorProblema(sessaoData.problemaId);
                    setSessoes(problemaSessoes.content);

                } catch (erro) {
                    console.error("Erro ao buscar detalhes", erro);
                } finally {
                    setLoading(false);
                }
            }

            carregarDados();
        }
    }, [turmaId, sessaoId]);

    useEffect(() => {
        if (sessao) {
            setFazAuto(sessao.autoavaliacao);
            setFazPares(sessao.avaliacaoPares);
        }
    }, [sessao]);

    // Estado para o usuário logado (Autoavaliação)
    const [selfUser, setSelfUser] = useState<IntegrationUser>({
        id: '1',
        nome: 'Davi Medeiros',
        funcao: 'Coordenador',
        isSelf: true,
        nota: 8,
    });

    // Estado para os pares (Avaliação de Pares)
    const [peers, setPeers] = useState<IntegrationUser[]>([
        {
            id: '2',
            nome: 'Guilherme Lima',
            funcao: 'Nenhum',
            nota: 8,
        },
        {
            id: '3',
            nome: 'Allany Victória',
            funcao: 'Sec. de Quadro',
            nota: 8,
        },
    ]);

    const handleSelfNotaChange = (_: Event, newValue: number | number[]) => {
        setSelfUser((prev) => ({ ...prev, nota: newValue as number }));
    };

    const handlePeerNotaChange = (id: string, newValue: number) => {
        setPeers((prev) =>
            prev.map((peer) => (peer.id === id ? { ...peer, nota: newValue } : peer))
        );
    };

    const handleSubmit = () => {
        const dadosEnviados = {
            autoavaliacao: selfUser,
            avaliacaoPares: peers,
        };
        console.log('Dados enviados:', dadosEnviados);
    };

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

    if (!sessao) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Typography sx={{ margin: "48px 0", textAlign: "center", color: "#c0341d", fontWeight: 500, fontFamily: "'Poppins', sans-serif" }}>
                        Sessão não encontrada ou ocorreu um erro na requisição.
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

    if (!fazAuto && !fazPares) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Typography sx={{ margin: "48px 0", textAlign: "center", color: "#c0341d", fontWeight: 500, fontFamily: "'Poppins', sans-serif" }}>
                        A sessão não permite autoavaliação ou avaliação em pares.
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
                {/* Header EXATAMENTE igual ao de SalaGeralPage */}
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

                {/* Back Button */}
                <Stack
                    direction="row"
                    sx={{
                        maxWidth: "450px", margin: "0 auto", mt: 4, px: 2, alignItems: "center"
                    }}
                >
                    <Button
                        startIcon={<ArrowBackIcon />}
                        onClick={() => navigate(-1)}
                        sx={{ textTransform: "none", color: "text.primary" }}
                    >
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 600,
                                lineHeight: '16px',
                                fontSize: '14px',
                                color: '#0066B3',
                            }}>
                            Voltar
                        </Typography>

                    </Button>

                </Stack>

                {/* Section - NavigationTitle */}
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: '8px 20px',
                        gap: '8px',
                        width: '100%',
                    }}
                >
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 700,
                                fontSize: '20px',
                                lineHeight: '28px',
                                color: '#0F172A',
                                letterSpacing: '-0.5px',
                            }}
                        >
                            {"Nome-sessão"} {/** TODO: AQUI COLOCAR O NOME DA SESSÂO  */}
                        </Typography>
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 600,
                                fontSize: '12px',
                                lineHeight: '16px',
                                color: '#0066B3',
                            }}
                        >
                            {nomeTurma}
                        </Typography>
                    </Box>

                    <Stack direction="row" alignItems="center" gap={0.5}>
                        <AccessTimeIcon sx={{ fontSize: 14, color: '#94A3B8' }} />
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 500,
                                fontSize: '12px',
                                lineHeight: '16px',
                                color: '#64748B',
                            }}
                        >
                            {sessao?.dataPlanejada}
                        </Typography>
                    </Stack>
                </Box>

                {/* IntroAndNotice */}
                <Stack spacing={1.5} sx={{ width: '100%', px: 1 }}>

                    {/* Alerta de bloqueio */}
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            padding: '5px 10px',
                            gap: '8px',
                            backgroundColor: 'rgba(255, 251, 235, 0.9)',
                            border: '1px solid rgba(253, 230, 138, 0.7)',
                            borderRadius: '12px',
                        }}
                    >
                        <WarningAmberIcon sx={{ color: '#D97706', fontSize: 20 }} />
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 700,
                                fontSize: '10px',
                                lineHeight: '16px',
                                color: '#78350F',
                            }}
                        >
                            Atente-se ao prazo para enviar a avaliação
                        </Typography>
                    </Box>
                </Stack>

                {/** AUTOAVALIAÇÃO */}
                {fazAuto && (<>
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: '10px',
                            width: '100%',
                            mt: 1,
                        }}
                    >
                        <Typography
                            sx={{
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 700,
                                fontSize: '14px',
                                color: '#000000',
                            }}
                        >
                            Sua autoavaliação
                        </Typography>
                    </Box>

                    <CardAvaliacao
                        usuario={selfUser}
                        onNotaChange={handleSelfNotaChange}
                    />
                </>)}

                {/** AVALIAÇÃO EM PARES */}
                {fazPares && (<>
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: '10px',
                            width: '100%',
                            mt: 1,
                        }}
                    >
                        <Typography
                            sx={{
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 700,
                                fontSize: '14px',
                                color: '#000000',
                            }}
                        >
                            Avaliação de Pares
                        </Typography>
                    </Box>

                    {/* Rollable Pairs Section */}
                    <Stack
                        spacing={1}
                        sx={{
                            width: '100%',
                            overflowY: 'auto',
                            boxShadow: 'inset 0px -2px 0px rgba(0, 0, 0, 0.25)',
                            pb: 1,
                        }}
                    >
                        {peers.map((peer) => (
                            <CardAvaliacao
                                key={peer.id}
                                usuario={peer}
                                onNotaChange={(_, val) => handlePeerNotaChange(peer.id, val as number)}
                            />
                        ))}
                    </Stack>
                </>)}

                {/* Footer / Submit Button */}
                <Box sx={{ width: '100%', mt: 1 }}>
                    <Button
                        fullWidth
                        variant="contained"
                        onClick={handleSubmit}
                        sx={{
                            height: '40px',
                            backgroundColor: '#056AB5',
                            borderRadius: '15px',
                            textTransform: 'none',
                            fontFamily: "'Poppins', sans-serif",
                            fontWeight: 700,
                            fontSize: '16px',
                            '&:hover': {
                                backgroundColor: '#04528d',
                            },
                        }}
                    >
                        Enviar
                    </Button>
                </Box>
            </div>
        </div>
    );
}

/* Subcomponente do Card de Avaliação */

