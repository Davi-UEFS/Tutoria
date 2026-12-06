import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Chip,
    Stack,
    Typography,
} from '@mui/material';
import type { SliderProps } from '@mui/material/Slider';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useNavigate, useParams } from 'react-router-dom';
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
import { obterNumeroSessaoNaTurma } from '../../../shared/utils/numeroSessao';

// Importação dos novos hooks do TanStack Query criados pela equipe
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useBuscarTodasSessoesDaTurma } from '../../../shared/hooks/query/useBuscarTodasSessoesDaTurma';
import { useBuscarMinhasAvaliacoes } from '../../../shared/hooks/query/useBuscarMinhasAvaliacoes';
import { useEnviarAutoavaliacao } from '../../../shared/hooks/update/useEnviarAutoavaliacao';
import { useEnviarAvaliacaoPares } from '../../../shared/hooks/update/useEnviarAvaliacaoPares';
import { useBuscarMeuPerfil } from '../../../shared/hooks/query/useBuscarMeuPerfil';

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
    const { data: sessao, isLoading: loadingSessao, error: erroSessao } = useBuscarSessaoPorId(sessaoId!, true);
    const {
        data: sessoesTurma = [],
        isLoading: loadingSessoesTurma,
        error: erroSessoesTurma,
    } = useBuscarTodasSessoesDaTurma(turmaId ?? '');
    const { data: usuario, isLoading: loadingUsuario } = useBuscarMeuPerfil();

    const enviarAutoavaliacao = useEnviarAutoavaliacao();
    const enviarAvaliacaoPares = useEnviarAvaliacaoPares();

    const { 
        data: minhasAvaliacoes, 
        isLoading: loadingAvaliacoes,
        error: erroAvaliacoes 
    } = useBuscarMinhasAvaliacoes(usuario?.id ?? '', sessaoId!, !!usuario && !!sessaoId, true);

    const [notaAuto, setNotaAuto] = useState<number | null>(null);
    const [justificativaAuto, setJustificativaAuto] = useState('');
    const [avaliacoesColegas, setAvaliacoesColegas] = useState<AvaliacaoColega[]>([]);
    const [erro, setErro] = useState<string | null>(null);
    const [sucesso, setSucesso] = useState<string | null>(null);
    const [editandoAuto, setEditandoAuto] = useState(true);
    const [editandoPares, setEditandoPares] = useState(true);
    const avaliacoesInicializadas = useRef(false);

    useEffect(() => {
        if (!minhasAvaliacoes) return;

        if (!avaliacoesInicializadas.current || !editandoAuto) {
            setNotaAuto(notaDaAvaliacao(minhasAvaliacoes.autoavaliacao));
            setJustificativaAuto(justificativaDaAvaliacao(minhasAvaliacoes.autoavaliacao));
        }

        const idDoAvaliador = minhasAvaliacoes.autoavaliacao?.avaliadorId
            ?? minhasAvaliacoes.avaliacoesColegas[0]?.avaliadorId
            ?? usuario?.id;

        const idsColegas = new Set<string>([
            ...(minhasAvaliacoes.colegasPendentes ?? []),
            ...(minhasAvaliacoes.avaliacoesColegas ?? []).map((avaliacao) => avaliacao.avaliadoId),
        ]);

        const avaliacaoPorColega = new Map(
            (minhasAvaliacoes.avaliacoesColegas ?? []).map((avaliacao) => [avaliacao.avaliadoId, avaliacao]),
        );

        const colegasDaSessao = (minhasAvaliacoes.colegas ?? [])
            .filter((aluno) => aluno.id !== idDoAvaliador && idsColegas.has(aluno.id))
            .map((aluno) => {
                const avaliacao = avaliacaoPorColega.get(aluno.id);
                return {
                    aluno,
                    nota: notaDaAvaliacao(avaliacao),
                    justificativa: justificativaDaAvaliacao(avaliacao),
                };
            });

        if (!avaliacoesInicializadas.current) {
            setAvaliacoesColegas(colegasDaSessao);
            setEditandoAuto(!minhasAvaliacoes.autoavaliacao);
            setEditandoPares(minhasAvaliacoes.colegasPendentes.length > 0);
            avaliacoesInicializadas.current = true;
        } else if (!editandoPares) {
            setAvaliacoesColegas(colegasDaSessao);
        }
    }, [editandoAuto, editandoPares, minhasAvaliacoes, usuario]);

    const alunoAusente = Boolean(erroAvaliacoes && ehErroAlunoAusente(erroAvaliacoes));

    const loading = loadingTurma || loadingSessao || loadingSessoesTurma || loadingAvaliacoes || loadingUsuario;

    const nomeTurma = turma?.nome ?? '';
    const fazAuto = Boolean(sessao?.autoavaliacao);
    const fazPares = Boolean(sessao?.avaliacaoPares);
    const autoEditavel = Boolean(minhasAvaliacoes?.autoavaliacaoEditavel);
    const paresEditavel = Boolean(minhasAvaliacoes?.paresEditavel);

    const alunoAtual = usuario
        ? { id: usuario.id, nome: usuario.nome, fotoPerfilUrl: usuario.fotoPerfilUrl }
        : null;

    const numeroSessao = useMemo(() => {
        if (!sessao) return null;
        return obterNumeroSessaoNaTurma(sessoesTurma, sessao.id);
    }, [sessao, sessoesTurma]);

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
    const podeEnviarAuto = sessaoEmAndamento && fazAuto && autoEditavel && editandoAuto && Boolean(alunoAtual);
    const podeEnviarPares = sessaoEmAndamento && fazPares && paresEditavel && editandoPares && avaliacoesColegas.length > 0;
    const notasColegasIncompletas = avaliacoesColegas.some((item) => item.nota === null);
    const autoavaliacaoEnviada = Boolean(minhasAvaliacoes?.autoavaliacao);
    const paresEnviados = Boolean(minhasAvaliacoes?.avaliacoesColegas.length)
        && (minhasAvaliacoes?.colegasPendentes.length ?? 0) === 0;

    const voltarParaSessoes = (mensagemAvaliacao: string) => {
        if (!turmaId) {
            navigate(-1);
            return;
        }
        navigate(`/aluno/turmas/${turmaId}/sessoes`, {
            state: { mensagemAvaliacao },
        });
    };

    async function salvarAutoavaliacao() {
        if (!sessaoId) return;
        setErro(null);
        setSucesso(null);
        if (!podeEnviarAuto) return;
        if (notaAuto === null) {
            setErro('Selecione uma nota para sua autoavaliação.');
            return;
        }
        try {
            const autoavaliacaoSalva = await enviarAutoavaliacao.mutateAsync({
                sessaoId,
                dados: {
                    nota: notaAuto,
                    justificativa: justificativaAuto.trim() || undefined,
                },
            });
            setNotaAuto(notaDaAvaliacao(autoavaliacaoSalva));
            setJustificativaAuto(justificativaDaAvaliacao(autoavaliacaoSalva));
            setEditandoAuto(false);
            setSucesso('Autoavaliação salva. Você pode consultá-la ou editá-la enquanto estiver liberada.');
            const paresAindaEmEdicao = fazPares && paresEditavel
                && (editandoPares || (minhasAvaliacoes?.colegasPendentes.length ?? 0) > 0);
            if (!paresAindaEmEdicao) {
                voltarParaSessoes('Autoavaliação enviada. Você pode reabri-la pela sessão enquanto estiver liberada.');
            }
        } catch (error) {
            console.error('Erro ao enviar autoavaliação:', error);
            setErro(error instanceof Error ? error.message : 'Não foi possível salvar a autoavaliação. Tente novamente.');
        }
    }

    async function salvarAvaliacaoPares() {
        if (!sessaoId) return;
        setErro(null);
        setSucesso(null);
        if (!podeEnviarPares) return;
        if (notasColegasIncompletas) {
            setErro('Selecione uma nota para cada colega listado.');
            return;
        }

        try {
            const paresSalvos = await enviarAvaliacaoPares.mutateAsync({
                sessaoId,
                dados: {
                    avaliacoes: avaliacoesColegas.map((item) => ({
                        avaliadoId: item.aluno.id,
                        nota: item.nota as number,
                        justificativa: item.justificativa.trim() || undefined,
                    })),
                },
            });
            const porAluno = new Map(paresSalvos.map((avaliacao) => [avaliacao.avaliadoId, avaliacao]));
            setAvaliacoesColegas((atuais) => atuais.map((item) => {
                const salva = porAluno.get(item.aluno.id);
                return salva
                    ? { ...item, nota: notaDaAvaliacao(salva), justificativa: justificativaDaAvaliacao(salva) }
                    : item;
            }));
            setEditandoPares(false);
            setSucesso('Avaliação por pares salva. Você pode consultá-la ou editá-la enquanto estiver liberada.');
            const autoAindaEmEdicao = fazAuto && autoEditavel && editandoAuto;
            if (!autoAindaEmEdicao) {
                voltarParaSessoes('Avaliação por pares enviada. Você pode reabri-la pela sessão enquanto estiver liberada.');
            }
        } catch (error) {
            console.error('Erro ao enviar avaliação por pares:', error);
            if (ehErroAlunoAusente(error)) {
                return;
            }
            setErro(error instanceof Error
                ? error.message
                : 'Não foi possível salvar a avaliação por pares. Tente novamente.');
        }
    }

    if (loading) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Box sx={{ margin: '48px 0', textAlign: 'center', color: 'var(--tutoria-texto-secundario, #7c8a9c)' }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", mb: 2 }}>
                            Carregando dados da sessão...
                        </Typography>
                        <CircularProgress size={30} sx={{ color: 'var(--tutoria-texto-secundario, #7c8a9c)' }} />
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

    if (erroSessoesTurma) {
        return (
            <div className="sala">
                <div className="sala__conteudo">
                    <Alert severity="error" sx={{ mt: 4 }}>
                        {erroSessoesTurma instanceof Error ? erroSessoesTurma.message : 'Não foi possível calcular a numeração da sessão.'}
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
                    <Typography sx={{ margin: '48px 0', textAlign: 'center', color: 'var(--tutoria-texto-erro, #c0341d)', fontWeight: 500, fontFamily: "'Poppins', sans-serif" }}>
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

                <Stack direction="row" sx={{ width: '100%', mt: 4, px: 1, alignItems: 'center' }}>
                    <Button variant="text" startIcon={<ArrowBackIcon fontSize="large" />} onClick={() => navigate(-1)} sx={{ textTransform: 'none' }}>
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: 20, color: 'var(--tutoria-link, #0066B3)' }}>
                            Voltar
                        </Typography>
                    </Button>
                </Stack>

                <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '8px 20px', gap: '8px', width: '100%' }}>
                    <Box sx={{ textAlign: 'center' }}>
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 20, lineHeight: '28px', color: 'var(--tutoria-texto, #0F172A)', letterSpacing: '-0.5px' }}>
                            {numeroSessao ? `Sessão ${numeroSessao}` : 'Sessão'}
                        </Typography>
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 600, fontSize: 12, lineHeight: '16px', color: 'var(--tutoria-link, #0066B3)' }}>
                            {nomeTurma}
                        </Typography>
                    </Box>

                    <Stack direction="row" alignItems="center" gap={0.5}>
                        <AccessTimeIcon sx={{ fontSize: 14, color: 'var(--tutoria-texto-secundario, #94A3B8)' }} />
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: 12, lineHeight: '16px', color: 'var(--tutoria-texto-secundario, #64748B)' }}>
                            {formatarData(sessao.dataPlanejada)}
                        </Typography>
                    </Stack>
                </Box>

                <Stack spacing={1.5} sx={{ width: '100%', px: 1 }}>
                    <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 400, fontSize: 15, lineHeight: '23px', color: 'var(--tutoria-texto-secundario, #475569)' }}>
                        Avalie a sua participação e o desempenho individual de cada colega da turma.
                    </Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', padding: '5px 10px', gap: '8px', backgroundColor: 'var(--tutoria-fundo-aviso, rgba(255, 251, 235, 0.9))', border: '1px solid var(--tutoria-borda-aviso, rgba(253, 230, 138, 0.7))', borderRadius: '12px' }}>
                        <WarningAmberIcon sx={{ color: 'var(--tutoria-texto-aviso, #D97706)', fontSize: 25 }} />
                        <Typography sx={{ fontFamily: "'Inter', sans-serif", fontWeight: 700, fontSize: 15, lineHeight: '20px', color: 'var(--tutoria-texto-aviso, #78350F)' }}>
                            Atente-se ao prazo para enviar a avaliação.
                        </Typography>
                    </Box>
                </Stack>

                {erro && <Alert severity="error" sx={{ mt: 2 }}>{erro}</Alert>}
                {sucesso && <Alert severity="success" sx={{ mt: 2 }}>{sucesso}</Alert>}
                {((fazAuto && !autoEditavel) || (fazPares && !paresEditavel)) && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                        A avaliação só pode ser enviada ou alterada durante a sessão, após o professor liberá-la e registrar sua presença. Avaliações já enviadas continuam disponíveis para consulta.
                    </Alert>
                )}

                {fazAuto ? (
                    <Box sx={{ mt: 2 }}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 14, color: 'var(--tutoria-texto, #000000)' }}>
                                Sua autoavaliação
                            </Typography>
                            {autoavaliacaoEnviada && <Chip size="small" label="Enviada" color="success" variant="outlined" />}
                        </Stack>
                        {alunoCard ? (
                            <AvaliacaoCard
                                usuario={alunoCard}
                                onNotaChange={handleNotaAutoChange}
                                onJustificativaChange={setJustificativaAuto}
                                readOnly={!sessaoEmAndamento || !autoEditavel || !editandoAuto}
                            />
                        ) : (
                            <Alert severity="warning">
                                Carregando dados do usuário...
                            </Alert>
                        )}
                        {autoavaliacaoEnviada && !editandoAuto && (
                            <Button
                                variant="outlined"
                                onClick={() => {
                                    setErro(null);
                                    setSucesso(null);
                                    setEditandoAuto(true);
                                }}
                                disabled={!autoEditavel}
                                sx={{ mt: 1 }}
                            >
                                Editar autoavaliação
                            </Button>
                        )}
                        {editandoAuto && (
                            <Button
                                variant="contained"
                                onClick={() => void salvarAutoavaliacao()}
                                disabled={!podeEnviarAuto || notaAuto === null || enviarAutoavaliacao.isPending}
                                sx={{ mt: 1, textTransform: 'none' }}
                            >
                                {enviarAutoavaliacao.isPending
                                    ? 'Salvando...'
                                    : autoavaliacaoEnviada ? 'Salvar alterações' : 'Enviar autoavaliação'}
                            </Button>
                        )}
                    </Box>
                ) : (
                    <Alert severity="info" sx={{ mt: 2 }}>
                        Autoavaliação indisponível para esta sessão.
                    </Alert>
                )}

                {fazPares ? (
                    <Box sx={{ mt: 2 }}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: 14, color: 'var(--tutoria-texto, #000000)' }}>
                                Avaliação de pares
                            </Typography>
                            {paresEnviados && <Chip size="small" label="Enviada" color="success" variant="outlined" />}
                        </Stack>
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
                                    readOnly={!sessaoEmAndamento || !paresEditavel || !editandoPares}
                                />
                            )) : (
                                <Alert severity="info">Não há colegas pendentes ou elegíveis para avaliar nesta sessão.</Alert>
                            )}
                        </Stack>
                        {paresEnviados && !editandoPares && (
                            <Button
                                variant="outlined"
                                onClick={() => {
                                    setErro(null);
                                    setSucesso(null);
                                    setEditandoPares(true);
                                }}
                                disabled={!paresEditavel}
                                sx={{ mt: 1 }}
                            >
                                Editar avaliação por pares
                            </Button>
                        )}
                        {editandoPares && (
                            <Button
                                variant="contained"
                                onClick={() => void salvarAvaliacaoPares()}
                                disabled={
                                    !podeEnviarPares ||
                                    notasColegasIncompletas ||
                                    enviarAvaliacaoPares.isPending
                                }
                                sx={{ mt: 1, textTransform: 'none' }}
                            >
                                {enviarAvaliacaoPares.isPending
                                    ? 'Salvando...'
                                    : paresEnviados ? 'Salvar alterações' : 'Enviar avaliação por pares'}
                            </Button>
                        )}
                    </Box>
                ) : (
                    <Alert severity="info" sx={{ mt: 2 }}>
                        Avaliação por pares indisponível para esta sessão.
                    </Alert>
                )}

                {sucesso && (
                    <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<ArrowBackIcon />}
                        onClick={() => navigate(-1)}
                        sx={{ mt: 1, mb: 3, textTransform: 'none' }}
                    >
                        Voltar para a sessão
                    </Button>
                )}
            </div>
        </div>
    );
}
