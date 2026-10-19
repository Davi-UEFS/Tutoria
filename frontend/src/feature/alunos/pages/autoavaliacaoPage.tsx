import /*React,*/ { useState, useEffect } from 'react';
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
import { buscarSessao } from '../../sessoes/services/sessaoService';
import { buscarTurma } from '../../turmas/services/salaGeralService';
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das Abas

interface IntegrationUser {
    id: string;
    nome: string;
    funcao: string;
    fotoUrl?: string;
    isSelf?: boolean;
    nota: number;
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

    useEffect(() => {
        if (turmaId && sessaoId) {
            const carregarDados = async () => {
                try {
                    const [turmaData, sessaoData] = await Promise.all([
                        buscarTurma(turmaId),
                        buscarSessao(sessaoId)
                    ]);

                    setSessao(sessaoData);
                    setNomeTurma(turmaData.nome);

                    const problemaData = await buscarProblemaPorId(sessaoData.problemaId);
                    setProblema(problemaData);
                    if(problema){
                        // Do nothing
                    }
                } catch (erro) {
                    console.error("Erro ao buscar detalhes", erro);
                } finally {
                    setLoading(false);
                }
            }

            carregarDados();
        }
    }, [turmaId, sessaoId]);

    // Estado para o usuário logado (Autoavaliação)
    const [selfUser, setSelfUser] = useState<IntegrationUser>({
        id: '1',
        nome: 'Davi Medeiros',
        funcao: 'Líder',
        isSelf: true,
        nota: 8,
    });

    // Estado para os pares (Avaliação de Pares)
    const [peers, setPeers] = useState<IntegrationUser[]>([
        {
            id: '2',
            nome: 'Davi Medeiros',
            funcao: 'Relator',
            nota: 8,
        },
        {
            id: '3',
            nome: 'Carlos Oliveira',
            funcao: 'Membro',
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
                        onClick={() => navigate(`${base}/sessoes`)}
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
                    <Typography
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 400,
                            fontSize: '12px',
                            lineHeight: '23px',
                            color: '#475569',
                        }}
                    >
                        Avalie a sua participação e o desempenho individual de cada colega da turma.
                    </Typography>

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

                {/* Section 1 - Title */}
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
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '32px',
                            height: '32px',
                            backgroundColor: '#F0F9FF',
                            border: '1px solid #E0F2FE',
                            borderRadius: '12px',
                        }}
                    >
                        <Typography
                            sx={{
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 800,
                                fontSize: '12px',
                                color: '#0263B3',
                                letterSpacing: '-0.6px',
                            }}
                        >
                            01
                        </Typography>
                    </Box>
                    <Typography
                        sx={{
                            fontFamily: "'Poppins', sans-serif",
                            fontWeight: 700,
                            fontSize: '11px',
                            color: '#000000',
                        }}
                    >
                        Sua autoavaliação
                    </Typography>
                </Box>

                {/* Self Rate Card */}
                <CardAvaliacao
                    usuario={selfUser}
                    onNotaChange={handleSelfNotaChange}
                />

                {/* Section 2 - Title */}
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
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '32px',
                            height: '32px',
                            backgroundColor: '#F0F9FF',
                            border: '1px solid #E0F2FE',
                            borderRadius: '12px',
                        }}
                    >
                        <Typography
                            sx={{
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 800,
                                fontSize: '12px',
                                color: '#0263B3',
                                letterSpacing: '-0.6px',
                            }}
                        >
                            02
                        </Typography>
                    </Box>
                    <Typography
                        sx={{
                            fontFamily: "'Poppins', sans-serif",
                            fontWeight: 700,
                            fontSize: '11px',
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
                        maxHeight: '326px',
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

interface CardAvaliacaoProps {
    usuario: IntegrationUser;
    onNotaChange: (event: Event, value: number | number[]) => void;
}

function CardAvaliacao({ usuario, onNotaChange }: CardAvaliacaoProps) {
    return (
        <Box
            sx={{
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                padding: '16px',
                gap: '14px',
                width: '100%',
                backgroundColor: '#FFFFFF',
                border: '1px solid rgba(241, 245, 249, 0.8)',
                borderRadius: '16px',
                boxShadow:
                    '0px 8px 24px -4px rgba(16, 24, 40, 0.06), 0px 2px 6px -2px rgba(16, 24, 40, 0.04)',
            }}
        >
            {/* Cabecalho do Card */}
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid #F1F5F9',
                    pb: '12px',
                }}
            >
                <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    {/* Avatar com Badge "Eu" */}
                    <Box sx={{ position: 'relative', width: 48, height: 48 }}>
                        <Avatar
                            src={usuario.fotoUrl}
                            alt={usuario.nome}
                            sx={{
                                width: 48,
                                height: 48,
                                border: '2px solid rgba(0, 102, 179, 0.3)',
                            }}
                        />
                        {usuario.isSelf && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    right: -4,
                                    bottom: -4,
                                    backgroundColor: '#0066B3',
                                    border: '0.65px solid #FFFFFF',
                                    borderRadius: '9999px',
                                    padding: '2px 4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontFamily: "'Poppins', sans-serif",
                                        fontWeight: 600,
                                        fontSize: '6.4px',
                                        color: '#FFFFFF',
                                        lineHeight: 1,
                                    }}
                                >
                                    Eu
                                </Typography>
                            </Box>
                        )}
                    </Box>

                    {/* Nome e Função */}
                    <Box sx={{ ml: 1.5 }}>
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 700,
                                fontSize: '14px',
                                lineHeight: '18px',
                                color: '#0F172A',
                            }}
                        >
                            {usuario.nome}
                        </Typography>
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 500,
                                fontSize: '11px',
                                lineHeight: '16px',
                                color: '#64748B',
                            }}
                        >
                            {usuario.funcao}
                        </Typography>
                    </Box>
                </Box>

                {/* Placar / Nota */}
                <Box sx={{ textAlign: 'right' }}>
                    <Typography
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 600,
                            fontSize: '11px',
                            lineHeight: '16px',
                            color: '#94A3B8',
                            letterSpacing: '0.55px',
                            textTransform: 'uppercase',
                        }}
                    >
                        NOTA
                    </Typography>
                    <Typography
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 800,
                            fontSize: '16px',
                            lineHeight: '24px',
                            color: '#0066B3',
                            display: 'inline-block',
                        }}
                    >
                        {usuario.nota}
                    </Typography>
                    <Typography
                        component="span"
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 400,
                            fontSize: '12px',
                            color: '#94A3B8',
                            ml: 0.5,
                        }}
                    >
                        /10
                    </Typography>
                </Box>
            </Box>

            {/* Controle de Slider (0 a 10) */}
            <Box sx={{ pt: 1, px: 0.5 }}>
                <Slider
                    value={usuario.nota}
                    min={0}
                    max={10}
                    step={1}
                    onChange={onNotaChange}
                    sx={{
                        color: '#0066B3',
                        height: 8,
                        '& .MuiSlider-track': {
                            border: 'none',
                        },
                        '& .MuiSlider-rail': {
                            backgroundColor: '#E2E8F0',
                            opacity: 1,
                        },
                        '& .MuiSlider-thumb': {
                            height: 24,
                            width: 24,
                            backgroundColor: '#FFFFFF',
                            border: '3px solid #0066B3',
                            boxShadow: '0px 2px 6px rgba(0, 102, 179, 0.35)',
                            '&:focus, &:hover, &.Mui-active, &.Mui-focusVisible': {
                                boxShadow: '0px 2px 8px rgba(0, 102, 179, 0.5)',
                            },
                        },
                    }}
                />
                {/* Rótulos dos Números de 0 a 10 */}
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mt: -0.5,
                    }}
                >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <Typography
                            key={num}
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 600,
                                fontSize: '11px',
                                color: usuario.nota === num ? '#0066B3' : '#94A3B8',
                            }}
                        >
                            {num}
                        </Typography>
                    ))}
                </Box>
            </Box>
        </Box>
    );
}