import { useEffect, useState } from 'react';
import {
    Alert,
    AlertTitle,
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    Collapse,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Paper,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { useNavigate, useParams } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';

import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useAtualizarSessao } from '../../../shared/hooks/update/useAtualizarSessao';

import {
    avaliacaoService,
    type AvaliacaoAlunoResponse,
    type DadosNotaRevisaoAluno,
} from '../../../shared/services/avaliacaoService';

interface EdicaoRevisaoAluno {
    pesoTutor: string;
    pesoAuto: string;
    pesoPares: string;
    notaFinal: string;
}

const formatarNota = (valor: number | null | undefined, casas = 2): string => {
    if (valor === null || valor === undefined) return '—';
    return valor.toLocaleString('pt-BR', {
        minimumFractionDigits: casas,
        maximumFractionDigits: casas,
    });
};

export default function RevisaoNotasSessaoPage() {
    const navigate = useNavigate();
    const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();

    const { data: chamada, isLoading: carregandoChamada } = useBuscarChamada(
        sessaoId || '',
        Boolean(sessaoId)
    );
    const { data: sessao, isLoading: carregandoSessao } = useBuscarSessaoPorId(sessaoId || '');
    const atualizarSessaoMutation = useAtualizarSessao();

    const habilitaAuto = Boolean(sessao?.autoavaliacao);
    const habilitaPares = Boolean(sessao?.avaliacaoPares);
    const possuiAlgumPesoExtra = habilitaAuto || habilitaPares;

    const [carregandoRevisao, setCarregandoRevisao] = useState(true);
    const [salvandoRevisao, setSalvandoRevisao] = useState(false);
    const [alunoExpandidoId, setAlunoExpandidoId] = useState<string | null>(null);
    const [confirmacaoPendenciasAberta, setConfirmacaoPendenciasAberta] = useState(false);

    const [avaliacoesTutor, setAvaliacoesTutor] = useState<Record<string, AvaliacaoAlunoResponse>>(
        {}
    );
    const [notasBackendRevisao, setNotasBackendRevisao] = useState<
        Record<string, DadosNotaRevisaoAluno>
    >({});
    const [edicoesRevisao, setEdicoesRevisao] = useState<Record<string, EdicaoRevisaoAluno>>({});

    const alunosPresentes =
        chamada?.participacoes
            .filter((p) => p.presente)
            .map((p) => ({
                id: p.alunoId,
                nome: p.nome,
                fotoUrl: p.fotoPerfilUrl,
                cargo: p.papelNome ?? '',
            })) ?? [];

    useEffect(() => {
        if (!turmaId || !sessaoId || carregandoChamada || carregandoSessao) return;

        let ativo = true;

        const carregarTudo = async () => {
            setCarregandoRevisao(true);
            try {
                const presentes =
                    chamada?.participacoes.filter((p) => p.presente).map((p) => p.alunoId) ?? [];

                const respostasTutor = await Promise.allSettled(
                    presentes.map((alunoId) => avaliacaoService.obterAvaliacao(sessaoId, alunoId))
                );

                const mapaTutor: Record<string, AvaliacaoAlunoResponse> = {};
                respostasTutor.forEach((r, idx) => {
                    if (r.status === 'fulfilled' && r.value.itens.length > 0) {
                        mapaTutor[presentes[idx]] = r.value;
                    }
                });

                const dadosBack = await avaliacaoService.obterRevisaoNotasSessao(
                    turmaId,
                    sessaoId,
                    presentes,
                    mapaTutor
                );

                if (!ativo) return;

                setAvaliacoesTutor(mapaTutor);
                setNotasBackendRevisao(dadosBack);

                const iniciais: Record<string, EdicaoRevisaoAluno> = {};
                presentes.forEach((id) => {
                    const item = dadosBack[id];
                    iniciais[id] = {
                        pesoTutor:
                            item?.pesoNotaTutor !== null && item?.pesoNotaTutor !== undefined
                                ? String(item.pesoNotaTutor)
                                : '',
                        pesoAuto:
                            habilitaAuto &&
                                item?.pesoAutoavaliacao !== null &&
                                item?.pesoAutoavaliacao !== undefined
                                ? String(item.pesoAutoavaliacao)
                                : '',
                        pesoPares:
                            habilitaPares &&
                                item?.pesoAvaliacaoPares !== null &&
                                item?.pesoAvaliacaoPares !== undefined
                                ? String(item.pesoAvaliacaoPares)
                                : '',
                        notaFinal:
                            item?.notaSessaoFinal !== null && item?.notaSessaoFinal !== undefined
                                ? String(item.notaSessaoFinal)
                                : '',
                    };
                });
                setEdicoesRevisao(iniciais);
            } finally {
                if (ativo) setCarregandoRevisao(false);
            }
        };

        void carregarTudo();

        return () => {
            ativo = false;
        };
    }, [turmaId, sessaoId, chamada, carregandoChamada, carregandoSessao, habilitaAuto, habilitaPares]);

    const atualizarCampoRevisao = (alunoId: string, parcial: Partial<EdicaoRevisaoAluno>) => {
        setEdicoesRevisao((atual) => ({
            ...atual,
            [alunoId]: {
                ...(atual[alunoId] ?? { pesoTutor: '', pesoAuto: '', pesoPares: '', notaFinal: '' }),
                ...parcial,
            },
        }));
    };

    // 1) Alunos presentes sem nota de rubrica e sem Nota Final informada manualmente
    const alunosSemNotaLancada = alunosPresentes.filter((aluno) => {
        const temRubrica =
            Boolean(avaliacoesTutor[aluno.id]?.itens?.length) ||
            notasBackendRevisao[aluno.id]?.notaTutor !== null;
        const notaFinalDigitada = edicoesRevisao[aluno.id]?.notaFinal?.trim() ?? '';
        const temNotaFinalManual =
            notaFinalDigitada !== '' && !Number.isNaN(Number(notaFinalDigitada));

        return !temRubrica && !temNotaFinalManual;
    });

    // 2) Alunos avaliados, mas cuja nota do tutor ou nota final está zerada (0)
    const alunosComNotaZerada = alunosPresentes.filter((aluno) => {
        if (alunosSemNotaLancada.some((s) => s.id === aluno.id)) return false;
        const dadosBack = notasBackendRevisao[aluno.id];
        const edicao = edicoesRevisao[aluno.id];
        const notaFinalDigitada =
            edicao && edicao.notaFinal.trim() !== '' && !Number.isNaN(Number(edicao.notaFinal))
                ? Number(edicao.notaFinal)
                : null;
        const notaFinalConsiderada = notaFinalDigitada ?? dadosBack?.notaSessaoFinal ?? null;
        return dadosBack?.notaTutor === 0 || notaFinalConsiderada === 0;
    });

    const executarConclusaoDefinitiva = async () => {
        if (!sessaoId || !sessao || alunosSemNotaLancada.length > 0) return;

        setSalvandoRevisao(true);
        try {
            const converterOuNulo = (txt: string): number | null => {
                if (txt.trim() === '') return null;
                const num = Number(txt);
                return Number.isNaN(num) ? null : num;
            };

            await avaliacaoService.salvarRevisaoNotasSessao(sessaoId, {
                sessaoId,
                alunos: alunosPresentes.map((aluno) => {
                    const edicao = edicoesRevisao[aluno.id];
                    return {
                        alunoId: aluno.id,
                        pesoNotaTutor:
                            edicao && possuiAlgumPesoExtra ? converterOuNulo(edicao.pesoTutor) : null,
                        pesoAutoavaliacao:
                            edicao && habilitaAuto ? converterOuNulo(edicao.pesoAuto) : null,
                        pesoAvaliacaoPares:
                            edicao && habilitaPares ? converterOuNulo(edicao.pesoPares) : null,
                        notaSessaoFinal: edicao ? converterOuNulo(edicao.notaFinal) : null,
                    };
                }),
            });

            if (sessao.status !== 'CONCLUIDA') {
                await atualizarSessaoMutation.mutateAsync({
                    sessao: sessaoId,
                    problema: sessao.problemaId,
                    dataPlanejada: sessao.dataPlanejada.slice(0, 10),
                    status: 'CONCLUIDA',
                    autoavaliacao: sessao.autoavaliacao,
                    avaliacaoPares: sessao.avaliacaoPares,
                });
            }

            localStorage.removeItem(`@avaliacoes_rascunho_${sessaoId}`);
            navigate(`/turmas/${turmaId}/sessoes`);
        } catch (error) {
            console.error('Erro ao concluir sessão:', error);
            navigate(`/turmas/${turmaId}/sessoes`);
        } finally {
            setSalvandoRevisao(false);
            setConfirmacaoPendenciasAberta(false);
        }
    };

    const handleClicarConfirmar = () => {
        if (alunosSemNotaLancada.length > 0) return;
        if (alunosComNotaZerada.length > 0) {
            setConfirmacaoPendenciasAberta(true);
            return;
        }
        void executarConclusaoDefinitiva();
    };

    const voltarParaRubricaDoAluno = (alunoId?: string) => {
        const sufixo = alunoId ? `?alunoId=${encodeURIComponent(alunoId)}` : '';
        navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao${sufixo}`);
    };

    const carregandoTudo = carregandoChamada || carregandoSessao || carregandoRevisao;

    return (
        <Container maxWidth="md" sx={{ py: 3 }}>
            <AppScreenHeader
                title="Voltar às rubricas"
                onBack={() => voltarParaRubricaDoAluno()}
                sx={{
                    py: 0,
                    ml: 0,
                    mb: 1.5,
                    bgcolor: 'transparent',
                    '& .MuiTypography-root': {
                        fontSize: { xs: 18, sm: 22 },
                        fontWeight: 700,
                    },
                }}
            />

            <Box sx={{ mb: 2.5 }}>
                <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
                    Revisão Final de Notas da Sessão
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    {possuiAlgumPesoExtra
                        ? 'Confira as notas dos alunos presentes. Toque em um aluno caso queira ajustar pesos ou informar a nota final.'
                        : 'Confira as notas dos alunos presentes. Toque em um aluno caso queira informar a nota final.'}
                </Typography>
            </Box>

            {carregandoTudo ? (
                <Stack direction="row" justifyContent="center" alignItems="center" spacing={1.5} py={8}>
                    <CircularProgress size={26} />
                    <Typography color="text.secondary">Carregando notas da sessão...</Typography>
                </Stack>
            ) : (
                <>
                    {/* AVISO 1: ALUNOS PRESENTES SEM NENHUMA NOTA DE RUBRICA LANÇADA */}
                    {alunosSemNotaLancada.length > 0 && (
                        <Alert
                            severity="error"
                            icon={<ErrorOutlineRoundedIcon />}
                            sx={{ mb: 2, borderRadius: 3 }}
                        >
                            <AlertTitle sx={{ fontWeight: 800 }}>
                                Há {alunosSemNotaLancada.length} aluno(s) presente(s) sem nota de rubrica!
                            </AlertTitle>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                                Para concluir a sessão, todos os alunos presentes precisam ter rubrica avaliada. Toque no nome abaixo para avaliar:
                            </Typography>
                            <Stack direction="row" flexWrap="wrap" gap={0.75}>
                                {alunosSemNotaLancada.map((aluno) => (
                                    <Chip
                                        key={aluno.id}
                                        label={`Avaliar ${aluno.nome}`}
                                        color="error"
                                        variant="outlined"
                                        size="small"
                                        onClick={() => voltarParaRubricaDoAluno(aluno.id)}
                                        sx={{ fontWeight: 700, bgcolor: '#FFFFFF' }}
                                    />
                                ))}
                            </Stack>
                        </Alert>
                    )}

                    {/* AVISO 2: ALUNOS COM NOTA ZERADA (0,00) */}
                    {alunosComNotaZerada.length > 0 && (
                        <Alert
                            severity="warning"
                            icon={<WarningAmberRoundedIcon />}
                            sx={{ mb: 2, borderRadius: 3 }}
                        >
                            <AlertTitle sx={{ fontWeight: 800 }}>
                                Atenção: {alunosComNotaZerada.length} aluno(s) com nota zerada (0,00)
                            </AlertTitle>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                                Confira se a nota zerada está correta antes de encerrar a sessão:
                            </Typography>
                            <Stack direction="row" flexWrap="wrap" gap={0.75}>
                                {alunosComNotaZerada.map((aluno) => (
                                    <Chip
                                        key={aluno.id}
                                        label={aluno.nome}
                                        color="warning"
                                        variant="outlined"
                                        size="small"
                                        onClick={() => voltarParaRubricaDoAluno(aluno.id)}
                                        sx={{ fontWeight: 700, bgcolor: '#FFFFFF' }}
                                    />
                                ))}
                            </Stack>
                        </Alert>
                    )}

                    {/* LISTA DE CARDS COMPACTOS EXPANSÍVEIS (UM EMBAIXO DO OUTRO) */}
                    <Stack spacing={1.25} sx={{ mb: 3 }}>
                        {alunosPresentes.map((aluno) => {
                            const dadosBack = notasBackendRevisao[aluno.id];
                            const edicao = edicoesRevisao[aluno.id] ?? {
                                pesoTutor: '',
                                pesoAuto: '',
                                pesoPares: '',
                                notaFinal: '',
                            };
                            const expandido = alunoExpandidoId === aluno.id;
                            const semNota = alunosSemNotaLancada.some((s) => s.id === aluno.id);
                            const notaZerada = alunosComNotaZerada.some((z) => z.id === aluno.id);

                            const notaFinalExibida =
                                edicao.notaFinal.trim() !== '' && !Number.isNaN(Number(edicao.notaFinal))
                                    ? Number(edicao.notaFinal)
                                    : (dadosBack?.notaSessaoFinal ?? (!possuiAlgumPesoExtra ? dadosBack?.notaTutor : null));

                            return (
                                <Paper
                                    key={aluno.id}
                                    variant="outlined"
                                    sx={{
                                        borderRadius: 2.5,
                                        overflow: 'hidden',
                                        borderWidth: semNota || notaZerada || expandido ? 1.5 : 1,
                                        borderColor: semNota
                                            ? 'error.main'
                                            : notaZerada
                                                ? 'warning.main'
                                                : expandido
                                                    ? 'primary.main'
                                                    : 'divider',
                                    }}
                                >
                                    {/* FAIXA FINA (~60px) */}
                                    <Box
                                        onClick={() => setAlunoExpandidoId(expandido ? null : aluno.id)}
                                        sx={{
                                            px: 1.5,
                                            py: 1.25,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: 1.5,
                                            cursor: 'pointer',
                                            '&:hover': { bgcolor: 'action.hover' },
                                        }}
                                    >
                                        <Stack direction="row" alignItems="center" spacing={1.25} minWidth={0}>
                                            <Avatar
                                                src={aluno.fotoUrl ?? undefined}
                                                alt={aluno.nome}
                                                sx={{ width: 38, height: 38 }}
                                            >
                                                {aluno.nome.charAt(0)}
                                            </Avatar>

                                            <Box minWidth={0}>
                                                <Stack direction="row" alignItems="center" flexWrap="wrap" gap={0.75}>
                                                    <Typography variant="subtitle2" fontWeight={800} noWrap>
                                                        {aluno.nome}
                                                    </Typography>
                                                    {aluno.cargo && (
                                                        <Chip
                                                            label={aluno.cargo}
                                                            size="small"
                                                            sx={{ height: 20, fontSize: 10 }}
                                                        />
                                                    )}
                                                    {semNota && (
                                                        <Chip
                                                            label="Sem nota"
                                                            color="error"
                                                            size="small"
                                                            sx={{ height: 20, fontSize: 10, fontWeight: 700 }}
                                                        />
                                                    )}
                                                    {notaZerada && (
                                                        <Chip
                                                            label="Nota 0"
                                                            color="warning"
                                                            size="small"
                                                            sx={{ height: 20, fontSize: 10, fontWeight: 700 }}
                                                        />
                                                    )}
                                                </Stack>

                                                <Typography variant="caption" color="text.secondary" display="block">
                                                    Tutor: <strong>{formatarNota(dadosBack?.notaTutor, 1)}</strong>
                                                    {possuiAlgumPesoExtra && edicao.pesoTutor
                                                        ? ` (${edicao.pesoTutor}%)`
                                                        : ''}
                                                    {habilitaAuto && (
                                                        <>
                                                            {' · '}Auto:{' '}
                                                            <strong>{formatarNota(dadosBack?.notaAutoavaliacao, 1)}</strong>
                                                            {edicao.pesoAuto ? ` (${edicao.pesoAuto}%)` : ''}
                                                        </>
                                                    )}
                                                    {habilitaPares && (
                                                        <>
                                                            {' · '}Pares:{' '}
                                                            <strong>{formatarNota(dadosBack?.notaAvaliacaoPares, 1)}</strong>
                                                            {edicao.pesoPares ? ` (${edicao.pesoPares}%)` : ''}
                                                        </>
                                                    )}
                                                </Typography>
                                            </Box>
                                        </Stack>

                                        <Stack direction="row" alignItems="center" spacing={1} flexShrink={0}>
                                            <Box textAlign="right">
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    display="block"
                                                    sx={{ fontSize: 10 }}
                                                >
                                                    FINAL
                                                </Typography>
                                                <Typography
                                                    variant="subtitle1"
                                                    fontWeight={800}
                                                    color={semNota ? 'error.main' : 'primary.main'}
                                                    lineHeight={1.1}
                                                >
                                                    {formatarNota(notaFinalExibida, 2)}
                                                </Typography>
                                            </Box>
                                            <EditRoundedIcon
                                                fontSize="small"
                                                color={expandido ? 'primary' : 'action'}
                                            />
                                        </Stack>
                                    </Box>

                                    {/* ÁREA EXPANSÍVEL SÓ COM PESOS HABILITADOS E NOTA FINAL */}
                                    <Collapse in={expandido} timeout="auto" unmountOnExit>
                                        <Box
                                            sx={{
                                                p: 1.5,
                                                pt: 1.25,
                                                bgcolor: '#FFFFFF',
                                                borderTop: '1px dashed',
                                                borderColor: 'divider',
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                                                    gap: 1,
                                                }}
                                            >
                                                {possuiAlgumPesoExtra && (
                                                    <TextField
                                                        label="Peso Tutor (%)"
                                                        type="number"
                                                        size="small"
                                                        value={edicao.pesoTutor}
                                                        onChange={(e) =>
                                                            atualizarCampoRevisao(aluno.id, { pesoTutor: e.target.value })
                                                        }
                                                    />
                                                )}
                                                {habilitaAuto && (
                                                    <TextField
                                                        label="Peso Auto (%)"
                                                        type="number"
                                                        size="small"
                                                        value={edicao.pesoAuto}
                                                        onChange={(e) =>
                                                            atualizarCampoRevisao(aluno.id, { pesoAuto: e.target.value })
                                                        }
                                                    />
                                                )}
                                                {habilitaPares && (
                                                    <TextField
                                                        label="Peso Pares (%)"
                                                        type="number"
                                                        size="small"
                                                        value={edicao.pesoPares}
                                                        onChange={(e) =>
                                                            atualizarCampoRevisao(aluno.id, { pesoPares: e.target.value })
                                                        }
                                                    />
                                                )}
                                                <TextField
                                                    label="Nota Final"
                                                    placeholder="Calculada pelo back"
                                                    type="number"
                                                    size="small"
                                                    value={edicao.notaFinal}
                                                    onChange={(e) =>
                                                        atualizarCampoRevisao(aluno.id, { notaFinal: e.target.value })
                                                    }
                                                />
                                            </Box>
                                        </Box>
                                    </Collapse>
                                </Paper>
                            );
                        })}
                    </Stack>

                    <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.5}>
                        <Button
                            fullWidth
                            variant="outlined"
                            size="large"
                            disabled={salvandoRevisao}
                            onClick={() => voltarParaRubricaDoAluno()}
                            sx={{ py: 1.3, borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
                        >
                            Voltar para rubricas
                        </Button>
                        <Button
                            fullWidth
                            variant="contained"
                            color="success"
                            size="large"
                            disabled={salvandoRevisao || alunosSemNotaLancada.length > 0}
                            onClick={handleClicarConfirmar}
                            sx={{ py: 1.3, borderRadius: 3, fontWeight: 700, textTransform: 'none' }}
                        >
                            {alunosSemNotaLancada.length > 0
                                ? `Falta avaliar ${alunosSemNotaLancada.length} aluno(s)`
                                : salvandoRevisao
                                    ? 'Concluindo sessão...'
                                    : 'Confirmar notas e Concluir Sessão'}
                        </Button>
                    </Stack>

                    {/* CONFIRMAÇÃO APENAS PARA NOTA ZERADA (NUNCA DEIXA CONCLUIR SEM RUBRICA) */}
                    <Dialog
                        open={confirmacaoPendenciasAberta}
                        onClose={() => !salvandoRevisao && setConfirmacaoPendenciasAberta(false)}
                        fullWidth
                        maxWidth="xs"
                    >
                        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 800 }}>
                            <WarningAmberRoundedIcon color="warning" />
                            Confirmar nota zerada?
                        </DialogTitle>
                        <DialogContent>
                            <Typography variant="body2" sx={{ mb: 1 }}>
                                • <strong>{alunosComNotaZerada.length} aluno(s)</strong> estão com{' '}
                                <strong>nota zerada (0,00)</strong>.
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Tem certeza de que deseja concluir e fechar a sessão mesmo assim?
                            </Typography>
                        </DialogContent>
                        <DialogActions sx={{ px: 3, pb: 2 }}>
                            <Button
                                onClick={() => setConfirmacaoPendenciasAberta(false)}
                                variant="outlined"
                                disabled={salvandoRevisao}
                            >
                                Revisar novamente
                            </Button>
                            {alunosSemNotaLancada.length === 0 && (
                                <Button
                                    onClick={() => void executarConclusaoDefinitiva()}
                                    variant="contained"
                                    color="error"
                                    disabled={salvandoRevisao}
                                >
                                    {salvandoRevisao ? 'Concluindo...' : 'Concluir mesmo assim'}
                                </Button>
                            )}
                        </DialogActions>
                    </Dialog>
                </>
            )}
        </Container>
    );
}