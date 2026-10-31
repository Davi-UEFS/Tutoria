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
import type { Sessao } from '../../../shared/services/sessaoService';
import { buscarSessao, listarSessoesPorProblema } from '../../../shared/services/sessaoService';
import { buscarTurma } from '../../../shared/services/salaGeralService';
import { turmaService } from '../../../shared/services/turmaService';
import {
    autoavaliacaoService,
    AutoavaliacaoApiError,
    type AvaliacaoParResponseDTO,
    type MinhasAvaliacoesResponseDTO,
} from '../../../shared/services/autoavaliacaoService';
import {
    AvaliacaoCard,
    type AvaliacaoCardUsuario,
} from '../components/AvaliacaoCard';
import '../../turmas/pages/SalaGeralPage.css';
import { alunoService, type PerfilUsuario } from '../../../shared/services/alunoService';

interface AlunoTurma {
    id: string;
    nome: string;
    fotoPerfilUrl?: string | null;
}

interface AvaliacaoColega {
    aluno: AlunoTurma;
    nota: number | null;
    justificativa: string;
}

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Turma', caminho: '/integrantes' },
];

function normalizarNome(nome?: string): string {
    return (nome ?? '').trim().toLocaleLowerCase('pt-BR');
}

function compararData(a: Sessao, b: Sessao): number {
    return new Date(a.dataPlanejada).getTime() - new Date(b.dataPlanejada).getTime();
}

function formatarData(data?: string): string {
    if (!data) return 'Data não informada';

    const dataSomente = /^\d{4}-\d{2}-\d{2}$/.test(data)
        ? new Date(`${data}T12:00:00`)
        : new Date(data);

    if (Number.isNaN(dataSomente.getTime())) return data;
    return dataSomente.toLocaleDateString('pt-BR');
}

function notaDaAvaliacao(avaliacao?: AvaliacaoParResponseDTO | null): number | null {
    if (!avaliacao) return null;
    const nota = Number(avaliacao.notaEfetiva ?? avaliacao.nota);
    return Number.isFinite(nota) ? nota : null;
}

function justificativaDaAvaliacao(avaliacao?: AvaliacaoParResponseDTO | null): string {
    return avaliacao?.justificativaAluno ?? '';
}

function ehErroAlunoAusente(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;

    const mensagem = error instanceof Error
        ? error.message
        : '';

    const corpo = error instanceof AutoavaliacaoApiError
        ? typeof error.data === 'string'
            ? error.data
            : JSON.stringify(error.data ?? '')
        : '';

    const texto = `${mensagem} ${corpo}`.toLocaleLowerCase('pt-BR');

    return [
        'o aluno não participou da sessão',
        'aluno não esteve presente nesta sessão',
    ].some((mensagemAusencia) => texto.includes(mensagemAusencia));
}

export default function AutoavaliacaoPage() {
    const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
    const navigate = useNavigate();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState('');
    const [usuario, setUsuario] = useState<PerfilUsuario | null>(null);
    const [loading, setLoading] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [sessao, setSessao] = useState<Sessao | null>(null);
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [alunos, setAlunos] = useState<AlunoTurma[]>([]);
    const [minhasAvaliacoes, setMinhasAvaliacoes] = useState<MinhasAvaliacoesResponseDTO | null>(null);
    const [fazAuto, setFazAuto] = useState(false);
    const [fazPares, setFazPares] = useState(false);
    const [autoEditavel, setAutoEditavel] = useState(false);
    const [paresEditavel, setParesEditavel] = useState(false);
    const [notaAuto, setNotaAuto] = useState<number | null>(null);
    const [justificativaAuto, setJustificativaAuto] = useState('');
    const [avaliacoesColegas, setAvaliacoesColegas] = useState<AvaliacaoColega[]>([]);
    const [erro, setErro] = useState<string | null>(null);
    const [alunoAusente, setAlunoAusente] = useState(false);
    const [sucesso, setSucesso] = useState<string | null>(null);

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
            setAlunoAusente(false);

            try {
                const sessaoData = await buscarSessao(sessaoId);
                if (!ativo) return;
                setSessao(sessaoData);

                if (sessaoData.status !== 'EM_ANDAMENTO') {
                    setErro('Esta sessão não está em andamento. A avaliação só pode ser preenchida e enviada durante uma sessão em andamento.');
                    return;
                }

                let minhasData: MinhasAvaliacoesResponseDTO;

                try {
                    minhasData =
                        await autoavaliacaoService.consultarMinhasAvaliacoes(sessaoId);
                } catch (error: unknown) {
                    if (ehErroAlunoAusente(error)) {
                        if (ativo) {
                            setMinhasAvaliacoes(null);
                            setNotaAuto(null);
                            setJustificativaAuto('');
                            setAvaliacoesColegas([]);
                            setFazAuto(false);
                            setFazPares(false);
                            setAutoEditavel(false);
                            setParesEditavel(false);
                            setErro(null);
                            setAlunoAusente(true);
                        }

                        return;
                    }

                    throw error;
                }

                if (!ativo) return;

                const [turmaData, alunosData, meuPerfil] = await Promise.all([
                    buscarTurma(turmaId),
                    turmaService.listarAlunosDaTurma(turmaId),
                    alunoService.buscarMeuPerfil(),
                ]);
                const sessoesPaginadas = await listarSessoesPorProblema(sessaoData.problemaId);
                if (!ativo) return;

                setUsuario(meuPerfil);

                const listaAlunos = (alunosData ?? []) as AlunoTurma[];
                const idDoAvaliador = minhasData.autoavaliacao?.avaliadorId
                    ?? minhasData.avaliacoesColegas[0]?.avaliadorId
                    ?? meuPerfil?.id;

                const alunoPorId = idDoAvaliador
                    ? listaAlunos.find((aluno) => aluno.id === idDoAvaliador)
                    : undefined;

                const alunoPorNome = meuPerfil?.nome
                    ? listaAlunos.find((aluno) => normalizarNome(aluno.nome) === normalizarNome(meuPerfil.nome))
                    : undefined;

                const idAlunoAtual = alunoPorId?.id ?? alunoPorNome?.id ?? idDoAvaliador;

                const idsColegas = new Set<string>([
                    ...(minhasData.colegasPendentes ?? []),
                    ...(minhasData.avaliacoesColegas ?? []).map((avaliacao) => avaliacao.avaliadoId),
                ]);
                const avaliacaoPorColega = new Map(
                    (minhasData.avaliacoesColegas ?? []).map((avaliacao) => [avaliacao.avaliadoId, avaliacao]),
                );
                const colegasDaSessao = listaAlunos
                    .filter((aluno) => aluno.id !== idAlunoAtual && idsColegas.has(aluno.id))
                    .map((aluno) => {
                        const avaliacao = avaliacaoPorColega.get(aluno.id);
                        return {
                            aluno,
                            nota: notaDaAvaliacao(avaliacao),
                            justificativa: justificativaDaAvaliacao(avaliacao),
                        };
                    });

                setNomeTurma(turmaData.nome);
                setSessao(sessaoData);
                setSessoes(sessoesPaginadas.content ?? []);
                setAlunos(listaAlunos);
                setMinhasAvaliacoes(minhasData);
                setFazAuto(Boolean(sessaoData.autoavaliacao));
                setFazPares(Boolean(sessaoData.avaliacaoPares));
                setAutoEditavel(Boolean(minhasData.autoavaliacaoEditavel));
                setParesEditavel(Boolean(minhasData.paresEditavel));
                setNotaAuto(notaDaAvaliacao(minhasData.autoavaliacao));
                setJustificativaAuto(justificativaDaAvaliacao(minhasData.autoavaliacao));
                setAvaliacoesColegas(colegasDaSessao);
            } catch (error) {
                console.error('Erro ao carregar autoavaliação e avaliação de pares:', error);

                if (ativo) {
                    setErro(
                        error instanceof Error
                            ? error.message
                            : 'Não foi possível carregar os dados da sessão e da turma. Tente novamente.'
                    );
                }
            } finally {
                if (ativo) setLoading(false);
            }
        }

        void carregarDados();
        return () => {
            ativo = false;
        };
    }, [turmaId, sessaoId]);

    const idAvaliador = minhasAvaliacoes?.autoavaliacao?.avaliadorId
        ?? minhasAvaliacoes?.avaliacoesColegas[0]?.avaliadorId
        ?? usuario?.id;

    // Se não encontrar estritamente na lista da turma, usa os dados vindos do próprio perfil para não travar a tela
    const alunoAtual = useMemo(() => {
        if (idAvaliador) {
            const encontradoPorId = alunos.find((aluno) => aluno.id === idAvaliador);
            if (encontradoPorId) return encontradoPorId;
        }
        if (usuario?.nome) {
            const encontradoPorNome = alunos.find((aluno) => normalizarNome(aluno.nome) === normalizarNome(usuario.nome));
            if (encontradoPorNome) return encontradoPorNome;
        }
        // Fallback direto com o perfil do usuário logado
        return usuario ? { id: usuario.id, nome: usuario.nome, fotoPerfilUrl: usuario.fotoPerfilUrl } : null;
    }, [alunos, idAvaliador, usuario]);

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

    const sessaoEmAndamento = sessao?.status === 'EM_ANDAMENTO';
    const podeEnviarAuto = sessaoEmAndamento && fazAuto && autoEditavel && Boolean(alunoAtual);
    const podeEnviarPares = sessaoEmAndamento && fazPares && paresEditavel && avaliacoesColegas.length > 0;
    const notasColegasIncompletas = avaliacoesColegas.some((item) => item.nota === null);
    const podeSubmeter = (podeEnviarAuto || podeEnviarPares)
        && (!podeEnviarAuto || notaAuto !== null)
        && (!podeEnviarPares || !notasColegasIncompletas);

    async function handleSubmit() {
        if (!sessaoId) return;
        setErro(null);
        setSucesso(null);

        if (!podeEnviarAuto && !podeEnviarPares) {
            setErro('Não há avaliações editáveis ou colegas pendentes para enviar nesta sessão.');
            return;
        }
        if (podeEnviarAuto && notaAuto === null) {
            setErro('Selecione uma nota para sua autoavaliação.');
            return;
        }
        if (podeEnviarPares && notasColegasIncompletas) {
            setErro('Selecione uma nota para cada colega listado.');
            return;
        }

        setEnviando(true);
        try {
            const sessaoAtualizada = await buscarSessao(sessaoId);
            setSessao(sessaoAtualizada);
            if (sessaoAtualizada.status !== 'EM_ANDAMENTO') {
                setAutoEditavel(false);
                setParesEditavel(false);
                setErro('Esta sessão não está mais em andamento. A avaliação não foi enviada.');
                return;
            }

            if (podeEnviarAuto && notaAuto !== null) {
                const autoavaliacaoSalva = await autoavaliacaoService.enviarAutoavaliacao(sessaoId, {
                    nota: notaAuto,
                    justificativa: justificativaAuto.trim() || undefined,
                });
                setNotaAuto(notaDaAvaliacao(autoavaliacaoSalva));
                setJustificativaAuto(justificativaDaAvaliacao(autoavaliacaoSalva));
                setMinhasAvaliacoes((atuais) => atuais ? {
                    ...atuais,
                    autoavaliacao: autoavaliacaoSalva,
                } : atuais);
            }

            if (podeEnviarPares) {
                const paresSalvos = await autoavaliacaoService.enviarAvaliacaoPares(sessaoId, {
                    avaliacoes: avaliacoesColegas.map((item) => ({
                        avaliadoId: item.aluno.id,
                        nota: item.nota as number,
                        justificativa: item.justificativa.trim() || undefined,
                    })),
                });
                const porAluno = new Map(paresSalvos.map((avaliacao) => [avaliacao.avaliadoId, avaliacao]));
                setAvaliacoesColegas((atuais) => atuais.map((item) => {
                    const salva = porAluno.get(item.aluno.id);
                    return salva
                        ? { ...item, nota: notaDaAvaliacao(salva), justificativa: justificativaDaAvaliacao(salva) }
                        : item;
                }));
                setMinhasAvaliacoes((atuais) => atuais ? {
                    ...atuais,
                    avaliacoesColegas: paresSalvos,
                } : atuais);
            }
            setSucesso('Avaliação enviada com sucesso.');
        } catch (error) {
            console.error('Erro ao enviar avaliações:', error);
            if (ehErroAlunoAusente(error)) {
                setMinhasAvaliacoes(null);
                setNotaAuto(null);
                setJustificativaAuto('');
                setAvaliacoesColegas([]);
                setFazAuto(false);
                setFazPares(false);
                setAutoEditavel(false);
                setParesEditavel(false);
                setAlunoAusente(true);
                setErro(null);
                setSucesso(null);
                return;
            }
            setErro(error instanceof Error
                ? error.message
                : 'Não foi possível enviar a avaliação. Tente novamente.');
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

    if (alunoAusente) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Alert severity="error" sx={{ mt: 4 }}>
                        Você consta como ausente nesta sessão. Não concorda? Verifique a situação com seu tutor.
                    </Alert>
                    <Stack sx={{ alignItems: 'center', mt: 2 }}>
                        <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
                            Voltar
                        </Button>
                    </Stack>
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

    if (sessao.status !== 'EM_ANDAMENTO') {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Alert severity="warning" sx={{ mt: 4 }}>
                        {erro ?? 'Esta sessão não está em andamento. A avaliação só pode ser preenchida e enviada durante uma sessão em andamento.'}
                    </Alert>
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
                {((fazAuto && !autoEditavel) || (fazPares && !paresEditavel)) && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                        O back-end não liberou a edição de uma ou mais avaliações. Para enviar, a sessão deve estar em andamento, o tipo de avaliação precisa estar habilitado e sua presença deve estar registrada na chamada. As avaliações já enviadas permanecem disponíveis para consulta.
                    </Alert>
                )}



                {fazAuto ? (
                    <Box sx={{ mt: 2 }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 14, color: '#000000', mb: 1 }}>
                            Sua autoavaliação
                        </Typography>
                        {alunoCard ? (
                            <AvaliacaoCard
                                usuario={alunoCard}
                                onNotaChange={handleNotaAutoChange}
                                onJustificativaChange={setJustificativaAuto}
                                readOnly={!sessaoEmAndamento || !autoEditavel}
                            />
                        ) : (
                            <Alert severity="warning">
                                Carregando dados do usuário...
                            </Alert>
                        )}
                    </Box>
                ) :
                    <Alert severity="info" sx={{ mt: 2, backgroundColor: 'primary' }}>
                        Autoavaliação indisponível para esta sessão.
                    </Alert>
                }

                {fazPares ? (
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
                                    readOnly={!sessaoEmAndamento || !paresEditavel}
                                />
                            )) : (
                                <Alert severity="info">Não há colegas pendentes ou elegíveis para avaliar nesta sessão.</Alert>
                            )}
                        </Stack>
                    </Box>
                ) :
                    <Alert severity="info" sx={{ mt: 2, backgroundColor: 'primary' }}>
                        Avaliação por pares indisponível para esta sessão.
                    </Alert>
                }

                <Box sx={{ width: '100%', mt: 2, mb: 3 }}>
                    <Button
                        fullWidth
                        variant="contained"
                        onClick={() => void handleSubmit()}
                        disabled={enviando || !sessaoEmAndamento || !podeSubmeter}
                        sx={{ height: 40, backgroundColor: '#056AB5', borderRadius: '15px', textTransform: 'none', fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 16, '&:hover': { backgroundColor: '#04528d' } }}
                    >
                        {enviando ? 'Enviando...' : 'Enviar avaliação'}
                    </Button>
                </Box>
            </div>
        </div>
    );
}