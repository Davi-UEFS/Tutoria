import { useMemo, useState } from 'react';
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
import { useNavigate, useParams } from 'react-router-dom';
import type { Sessao } from '../../../shared/services/sessaoService';
import { 
    AutoavaliacaoApiError,
    type AvaliacaoParResponseDTO,
} from '../../../shared/services/autoavaliacaoService';
import {
    AvaliacaoCard,
    type AvaliacaoCardUsuario,
} from '../components/AvaliacaoCard';
import '../../turmas/pages/SalaGeralPage.css';
import { TurmaNavegacao } from '../components/TurmaNavegacaoAluno';
import { rolarParaInicio } from '../../../shared/utils/ui';

// Importação dos novos hooks do TanStack Query criados pela equipe
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useBuscarTodosAlunosDaTurma } from '../../../shared/hooks/query/useBuscarTodosAlunosDaTurma';
import { useBuscarTodasSessoesDoProblema } from '../../../shared/hooks/query/useBuscarTodasSessoesDoProblema';
import { useBuscarMinhasAvaliacoes } from '../../../shared/hooks/query/useBuscarMinhasAvaliacoes';
import { useEnviarAutoavaliacao } from '../../../shared/hooks/update/useEnviarAutoavaliacao';
import { useEnviarAvaliacaoPares } from '../../../shared/hooks/update/useEnviarAvaliacaoPares';

// Importação do hook de consulta de minhas avaliações se preferir (ou mantemos via state/effect controlado)
import { useQuery } from '@tanstack/react-query';
import { alunoService } from '../../../shared/services/alunoService';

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

    const mensagem = error instanceof Error ? error.message : '';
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

    const { data: turma, isLoading: loadingTurma } = useBuscarTurmaPorId(turmaId!);
    const { data: sessao, isLoading: loadingSessao, error: erroSessao } = useBuscarSessaoPorId(sessaoId!);
    const { data: alunos = [], isLoading: loadingAlunos } = useBuscarTodosAlunosDaTurma(turmaId!);
    const { data: sessoes = [] } = useBuscarTodasSessoesDoProblema(sessao?.problemaId!);
    const { data: usuario } = useQuery({
        queryKey: ['meuPerfil'],
        queryFn: () => alunoService.buscarMeuPerfil(),
        staleTime: 1000 * 60 * 10, // 10 minutos cacheado
    });

    const enviarAutoavaliacao = useEnviarAutoavaliacao();
    const enviarAvaliacaoPares = useEnviarAvaliacaoPares();

    const { 
        data: minhasAvaliacoes, 
        isLoading: loadingAvaliacoes,
        error: erroAvaliacoes 
    } = useBuscarMinhasAvaliacoes(usuario?.id ?? '', sessaoId!, !!usuario && !!sessaoId);

    const [enviando, setEnviando] = useState(false);
    const [notaAuto, setNotaAuto] = useState<number | null>(null);
    const [justificativaAuto, setJustificativaAuto] = useState('');
    const [avaliacoesColegas, setAvaliacoesColegas] = useState<AvaliacaoColega[]>([]);
    const [erro, setErro] = useState<string | null>(null);
    const [sucesso, setSucesso] = useState<string | null>(null);

    useMemo(() => {
        if (minhasAvaliacoes) {
            setNotaAuto(notaDaAvaliacao(minhasAvaliacoes.autoavaliacao));
            setJustificativaAuto(justificativaDaAvaliacao(minhasAvaliacoes.autoavaliacao));

            const idDoAvaliador = minhasAvaliacoes.autoavaliacao?.avaliadorId
                ?? minhasAvaliacoes.avaliacoesColegas[0]?.avaliadorId
                ?? usuario?.id;

            const alunoPorId = idDoAvaliador
                ? alunos.find((aluno) => aluno.id === idDoAvaliador)
                : undefined;

            const alunoPorNome = usuario?.nome
                ? alunos.find((aluno) => normalizarNome(aluno.nome) === normalizarNome(usuario.nome))
                : undefined;

            const idAlunoAtual = alunoPorId?.id ?? alunoPorNome?.id ?? idDoAvaliador;

            const idsColegas = new Set<string>([
                ...(minhasAvaliacoes.colegasPendentes ?? []),
                ...(minhasAvaliacoes.avaliacoesColegas ?? []).map((avaliacao) => avaliacao.avaliadoId),
            ]);

            const avaliacaoPorColega = new Map(
                (minhasAvaliacoes.avaliacoesColegas ?? []).map((avaliacao) => [avaliacao.avaliadoId, avaliacao]),
            );

            const colegasDaSessao = alunos
                .filter((aluno) => aluno.id !== idAlunoAtual && idsColegas.has(aluno.id))
                .map((aluno) => {
                    const avaliacao = avaliacaoPorColega.get(aluno.id);
                    return {
                        aluno,
                        nota: notaDaAvaliacao(avaliacao),
                        justificativa: justificativaDaAvaliacao(avaliacao),
                    };
                });

            setAvaliacoesColegas(colegasDaSessao);
        }
    }, [minhasAvaliacoes, alunos, usuario]);

    const alunoAusente = Boolean(erroAvaliacoes && ehErroAlunoAusente(erroAvaliacoes));

    const loading = loadingTurma || loadingSessao || loadingAlunos || loadingAvaliacoes;

    const nomeTurma = turma?.nome ?? '';
    const fazAuto = Boolean(sessao?.autoavaliacao);
    const fazPares = Boolean(sessao?.avaliacaoPares);
    const autoEditavel = Boolean(minhasAvaliacoes?.autoavaliacaoEditavel);
    const paresEditavel = Boolean(minhasAvaliacoes?.paresEditavel);

    const idAvaliador = minhasAvaliacoes?.autoavaliacao?.avaliadorId
        ?? minhasAvaliacoes?.avaliacoesColegas[0]?.avaliadorId
        ?? usuario?.id;

    const alunoAtual = useMemo(() => {
        if (idAvaliador) {
            const encontradoPorId = alunos.find((aluno) => aluno.id === idAvaliador);
            if (encontradoPorId) return encontradoPorId;
        }
        if (usuario?.nome) {
            const encontradoPorNome = alunos.find((aluno) => normalizarNome(aluno.nome) === normalizarNome(usuario.nome));
            if (encontradoPorNome) return encontradoPorNome;
        }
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
            if (sessao?.status !== 'EM_ANDAMENTO') {
                setErro('Esta sessão não está mais em andamento. A avaliação não foi enviada.');
                return;
            }

            if (podeEnviarAuto && notaAuto !== null) {
                const autoavaliacaoSalva = await enviarAutoavaliacao.mutateAsync({
                    sessaoId,
                    dados: {
                        nota: notaAuto,
                        justificativa: justificativaAuto.trim() || undefined,
                    }
                });
                setNotaAuto(notaDaAvaliacao(autoavaliacaoSalva));
                setJustificativaAuto(justificativaDaAvaliacao(autoavaliacaoSalva));
            }

            if (podeEnviarPares) {
                const paresSalvos = await enviarAvaliacaoPares.mutateAsync({
                    sessaoId,
                    dados: {
                        avaliacoes: avaliacoesColegas.map((item) => ({
                            avaliadoId: item.aluno.id,
                            nota: item.nota as number,
                            justificativa: item.justificativa.trim() || undefined,
                        }))
                    }
                });
                const porAluno = new Map(paresSalvos.map((avaliacao) => [avaliacao.avaliadoId, avaliacao]));
                setAvaliacoesColegas((atuais) => atuais.map((item) => {
                    const salva = porAluno.get(item.aluno.id);
                    return salva
                        ? { ...item, nota: notaDaAvaliacao(salva), justificativa: justificativaDaAvaliacao(salva) }
                        : item;
                }));
            }
            setSucesso('Avaliação enviada com sucesso.');
            rolarParaInicio();
        } catch (error) {
            console.error('Erro ao enviar avaliações:', error);
            if (ehErroAlunoAusente(error)) {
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

    if (erroSessao) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Alert severity="error" sx={{ mt: 4 }}>{erroSessao.message}</Alert>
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
                <TurmaNavegacao turmaId={turmaId!}/>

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
                ) : (
                    <Alert severity="info" sx={{ mt: 2 }}>
                        Autoavaliação indisponível para esta sessão.
                    </Alert>
                )}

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
                ) : (
                    <Alert severity="info" sx={{ mt: 2 }}>
                        Avaliação por pares indisponível para esta sessão.
                    </Alert>
                )}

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