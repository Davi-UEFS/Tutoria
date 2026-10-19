import { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Stack,
    Typography,
} from '@mui/material';
import type { SliderProps } from '@mui/material/Slider';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import type { Sessao } from '../../problemas/services/sessaoService';
import { buscarSessao, listarSessoesPorProblema } from '../../sessoes/services/sessaoService';
import { buscarTurma } from '../../turmas/services/salaGeralService';
import { turmaService } from '../../sessoes/services/turmaService';
import { enviarAutoavaliacao, enviarAvaliacaoPares } from '../services/avaliacaoService';
import {
    AvaliacaoCard,
    type AvaliacaoCardUsuario,
} from '../components/AvaliacaoCard';
import '../../turmas/pages/SalaGeralPage.css';

interface AlunoTurma {
    id: string;
    nome: string;
    fotoPerfilUrl?: string | null;
}

interface AvaliacaoColega {
    aluno: AlunoTurma;
    nota: number;
    justificativa: string;
}

interface UsuarioLocalStorage {
    id?: string;
    usuarioId?: string;
    userId?: string;
    sub?: string;
    nome?: string;
    tipo?: string;
    fotoPerfilUrl?: string;
}

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Turma', caminho: '/integrantes' },
];

function obterUsuarioLocal(): UsuarioLocalStorage {
    try {
        return JSON.parse(localStorage.getItem('@user') ?? '{}') as UsuarioLocalStorage;
    } catch {
        return {};
    }
}

function obterIdDoToken(): string | undefined {
    try {
        const token = localStorage.getItem('@token');
        if (!token) return undefined;
        const payload = token.split('.')[1];
        if (!payload) return undefined;
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
        const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
        const claims = JSON.parse(decoded) as { sub?: string; id?: string; usuarioId?: string };
        return claims.sub ?? claims.id ?? claims.usuarioId;
    } catch {
        return undefined;
    }
}

function normalizarNome(nome?: string): string {
    return (nome ?? '').trim().toLocaleLowerCase('pt-BR');
}

function compararData(a: Sessao, b: Sessao): number {
    return new Date(a.dataPlanejada).getTime() - new Date(b.dataPlanejada).getTime();
}

function formatarData(data?: string): string {
    if (!data) return 'Data não informada';

    // Evita que uma data ISO sem horário recue um dia por causa do fuso horário.
    const dataSomente = data.match(/^\d{4}-\d{2}-\d{2}$/)
        ? new Date(`${data}T12:00:00`)
        : new Date(data);

    if (Number.isNaN(dataSomente.getTime())) return data;
    return dataSomente.toLocaleDateString('pt-BR');
}

export default function AutoavaliacaoPage() {
    const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
    const navigate = useNavigate();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState('');
    const [loading, setLoading] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [sessao, setSessao] = useState<Sessao | null>(null);
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [alunos, setAlunos] = useState<AlunoTurma[]>([]);
    const [fazAuto, setFazAuto] = useState(false);
    const [fazPares, setFazPares] = useState(false);
    const [notaAuto, setNotaAuto] = useState(8);
    const [justificativaAuto, setJustificativaAuto] = useState('');
    const [avaliacoesColegas, setAvaliacoesColegas] = useState<AvaliacaoColega[]>([]);
    const [erro, setErro] = useState<string | null>(null);
    const [sucesso, setSucesso] = useState<string | null>(null);

    const usuarioLocal = useMemo(() => obterUsuarioLocal(), []);
    const usuarioId = usuarioLocal.id ?? usuarioLocal.usuarioId ?? usuarioLocal.userId ?? usuarioLocal.sub ?? obterIdDoToken();

    useEffect(() => {
        let ativo = true;

        async function carregarDados() {
            if (!turmaId || !sessaoId) {
                setErro('Não foi possível identificar a turma ou a sessão pela URL.');
                setLoading(false);
                return;
            }

            setLoading(true);
            setErro(null);

            try {
                const [turmaData, sessaoData, alunosData] = await Promise.all([
                    buscarTurma(turmaId),
                    buscarSessao(sessaoId),
                    turmaService.listarAlunosDaTurma(turmaId),
                ]);

                // TODO: RETIFICAR: confirmar se listarAlunosDaTurma retorna diretamente AlunoTurmaDTO[].
                const listaAlunos = (alunosData ?? []) as AlunoTurma[];
                const sessoesPaginadas = await listarSessoesPorProblema(sessaoData.problemaId);

                if (!ativo) return;

                setNomeTurma(turmaData.nome);
                setSessao(sessaoData);
                setAlunos(listaAlunos);
                setSessoes(sessoesPaginadas.content ?? []);
                setFazAuto(Boolean(sessaoData.autoavaliacao));
                setFazPares(Boolean(sessaoData.avaliacaoPares));
            } catch (error) {
                console.error('Erro ao carregar autoavaliação e avaliação de pares:', error);
                if (ativo) setErro('Não foi possível carregar os dados da sessão e da turma. Tente novamente.');
            } finally {
                if (ativo) setLoading(false);
            }
        }

        void carregarDados();
        return () => {
            ativo = false;
        };
    }, [turmaId, sessaoId]);

    const alunoAtual = useMemo(() => {
        if (usuarioId) {
            const encontradoPorId = alunos.find((aluno) => aluno.id === usuarioId);
            if (encontradoPorId) return encontradoPorId;
        }

        // Fallback enquanto o login não fornece o ID do usuário diretamente.
        // TODO: RETIFICAR: o ideal é o endpoint de login devolver o ID imutável do usuário.
        if (usuarioLocal.nome) {
            return alunos.find((aluno) => normalizarNome(aluno.nome) === normalizarNome(usuarioLocal.nome)) ?? null;
        }
        return null;
    }, [alunos, usuarioId, usuarioLocal.nome]);

    useEffect(() => {
        if (!alunoAtual) {
            setAvaliacoesColegas([]);
            return;
        }

        setAvaliacoesColegas(
            alunos
                .filter((aluno) => aluno.id !== alunoAtual.id)
                .map((aluno) => ({ aluno, nota: 8, justificativa: '' })),
        );
    }, [alunos, alunoAtual]);

    const numeroSessao = useMemo(() => {
        if (!sessao || sessoes.length === 0) return null;
        const ordenadas = [...sessoes].sort(compararData);
        const indice = ordenadas.findIndex((item) => item.id === sessao.id);
        return indice >= 0 ? indice + 1 : null;
    }, [sessao, sessoes]);

    const handleNotaAutoChange: NonNullable<SliderProps['onChange']> = (_event, value) => {
        if (typeof value === 'number') setNotaAuto(value);
    };

    const handleNotaColegaChange = (alunoId: string, nota: number) => {
        setAvaliacoesColegas((atuais) => atuais.map((item) =>
            item.aluno.id === alunoId ? { ...item, nota } : item,
        ));
    };

    const handleJustificativaColegaChange = (alunoId: string, justificativa: string) => {
        setAvaliacoesColegas((atuais) => atuais.map((item) =>
            item.aluno.id === alunoId ? { ...item, justificativa } : item,
        ));
    };

    async function handleSubmit() {
        if (!sessaoId) return;
        setErro(null);
        setSucesso(null);

        if (fazAuto && !alunoAtual) {
            setErro('Não foi possível identificar seu usuário entre os alunos da turma. Verifique se o login retorna o ID do usuário.');
            return;
        }

        if (fazPares && avaliacoesColegas.length === 0) {
            setErro('Não há colegas para avaliar nesta turma.');
            return;
        }

        setEnviando(true);
        try {
            const requisicoes: Promise<void>[] = [];

            if (fazAuto) {
                requisicoes.push(enviarAutoavaliacao(sessaoId, {
                    nota: notaAuto,
                    justificativa: justificativaAuto.trim() || undefined,
                }));
            }

            if (fazPares) {
                requisicoes.push(enviarAvaliacaoPares(sessaoId, {
                    avaliacoes: avaliacoesColegas.map((item) => ({
                        avaliadoId: item.aluno.id,
                        nota: item.nota,
                        justificativa: item.justificativa.trim() || undefined,
                    })),
                }));
            }

            await Promise.all(requisicoes);
            setSucesso('Avaliação enviada com sucesso.');
        } catch (error) {
            console.error('Erro ao enviar avaliações:', error);
            setErro('Não foi possível enviar a avaliação. Confira os endpoints no avaliacaoService e tente novamente.');
        } finally {
            setEnviando(false);
        }
    }

    if (loading) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Box sx={{ margin: '48px 0', textAlign: 'center', color: '#7c8a9c' }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", mb: 2 }}>
                            Carregando dados da sessão...
                        </Typography>
                        <CircularProgress size={30} sx={{ color: '#7c8a9c' }} />
                    </Box>
                </div>
            </div>
        );
    }

    if (!sessao) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Alert severity="error" sx={{ mt: 4 }}>{erro ?? 'Sessão não encontrada.'}</Alert>
                    <Stack sx={{ alignItems: 'center', mt: 2 }}>
                        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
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
                    <Typography sx={{ margin: '48px 0', textAlign: 'center', color: '#c0341d', fontWeight: 500, fontFamily: "'Poppins', sans-serif" }}>
                        A sessão não permite autoavaliação ou avaliação em pares.
                    </Typography>
                    <Stack sx={{ alignItems: 'center' }}>
                        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
                            Voltar
                        </Button>
                    </Stack>
                </div>
            </div>
        );
    }

    const alunoCard: AvaliacaoCardUsuario | null = alunoAtual ? {
        ...alunoAtual,
        isSelf: true,
        funcao: 'Sua participação',
        nota: notaAuto,
        justificativa: justificativaAuto,
    } : null;

    return (
        <div className="sala">
            <div className="sala__conteudo">
                <div className="titulo-linha">
                    <h1 className="titulo-linha__nome">{nomeTurma}</h1>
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

                <Stack direction="row" sx={{ maxWidth: 450, margin: '0 auto', mt: 4, px: 2, alignItems: 'center' }}>
                    <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ textTransform: 'none' }}>
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: 14, color: '#0066B3' }}>
                            Voltar
                        </Typography>
                    </Button>
                </Stack>

                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '8px 20px', gap: '8px', width: '100%' }}>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 20, lineHeight: '28px', color: '#0F172A', letterSpacing: '-0.5px' }}>
                            {numeroSessao ? `Sessão ${numeroSessao}` : 'Sessão'}
                        </Typography>
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: 12, lineHeight: '16px', color: '#0066B3' }}>
                            {nomeTurma}
                        </Typography>
                    </Box>

                    <Stack direction="row" alignItems="center" gap={0.5}>
                        <AccessTimeIcon sx={{ fontSize: 14, color: '#94A3B8' }} />
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: 12, lineHeight: '16px', color: '#64748B' }}>
                            {formatarData(sessao.dataPlanejada)}
                        </Typography>
                    </Stack>
                </Box>

                <Stack spacing={1.5} sx={{ width: '100%', px: 1 }}>
                    <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: 12, lineHeight: '23px', color: '#475569' }}>
                        Avalie a sua participação e o desempenho individual de cada colega da turma.
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', padding: '5px 10px', gap: '8px', backgroundColor: 'rgba(255, 251, 235, 0.9)', border: '1px solid rgba(253, 230, 138, 0.7)', borderRadius: '12px' }}>
                        <WarningAmberIcon sx={{ color: '#D97706', fontSize: 20 }} />
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 10, lineHeight: '16px', color: '#78350F' }}>
                            Atente-se ao prazo para enviar a avaliação.
                        </Typography>
                    </Box>
                </Stack>

                {erro && <Alert severity="error" sx={{ mt: 2 }}>{erro}</Alert>}
                {sucesso && <Alert severity="success" sx={{ mt: 2 }}>{sucesso}</Alert>}

                {fazAuto && (
                    <Box sx={{ mt: 2 }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 14, color: '#000000', mb: 1 }}>
                            Sua autoavaliação
                        </Typography>
                        {alunoCard ? (
                            <AvaliacaoCard
                                usuario={alunoCard}
                                onNotaChange={handleNotaAutoChange}
                                onJustificativaChange={setJustificativaAuto}
                            />
                        ) : (
                            <Alert severity="warning">
                                Não foi possível identificar você na lista de alunos. Confira se os dados de login incluem o ID do usuário ou se o nome coincide com o cadastro da turma.
                            </Alert>
                        )}
                    </Box>
                )}

                {fazPares && (
                    <Box sx={{ mt: 2 }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 14, color: '#000000', mb: 1 }}>
                            Avaliação de pares
                        </Typography>
                        <Stack spacing={1} sx={{ width: '100%', maxHeight: 600, overflowY: 'auto', pb: 1 }}>
                            {avaliacoesColegas.length > 0 ? avaliacoesColegas.map((item) => (
                                <AvaliacaoCard
                                    key={item.aluno.id}
                                    usuario={{
                                        ...item.aluno,
                                        nota: item.nota,
                                        justificativa: item.justificativa,
                                    }}
                                    onNotaChange={(_event, value) => {
                                        if (typeof value === 'number') handleNotaColegaChange(item.aluno.id, value);
                                    }}
                                    onJustificativaChange={(value) => handleJustificativaColegaChange(item.aluno.id, value)}
                                />
                            )) : (
                                <Alert severity="info">Não há outros alunos cadastrados nesta turma para avaliar.</Alert>
                            )}
                        </Stack>
                    </Box>
                )}

                <Box sx={{ width: '100%', mt: 2, mb: 3 }}>
                    <Button
                        fullWidth
                        variant="contained"
                        onClick={() => void handleSubmit()}
                        disabled={enviando || (fazAuto && !alunoAtual) || (fazPares && avaliacoesColegas.length === 0)}
                        sx={{ height: 40, backgroundColor: '#056AB5', borderRadius: '15px', textTransform: 'none', fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 16, '&:hover': { backgroundColor: '#04528d' } }}
                    >
                        {enviando ? 'Enviando...' : 'Enviar avaliação'}
                    </Button>
                </Box>
            </div>
        </div>
    );
}
