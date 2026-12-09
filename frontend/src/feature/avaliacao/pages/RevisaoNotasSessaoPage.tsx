import { useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, Checkbox, CircularProgress, Container, Drawer, FormControlLabel, IconButton, LinearProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import TuneIcon from '@mui/icons-material/Tune';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useAtualizarSessao } from '../../../shared/hooks/update/useAtualizarSessao';
import { avaliacaoService, type DecisaoNotas, type PesoRubricaSessao } from '../../../shared/services/avaliacaoService';
import { salvarFeedback } from '../../../shared/services/feedbackIndividualService';
import { useQueryClient } from '@tanstack/react-query';
import { normalizarPesosTurmaParaPercentual } from '../../turmas/utils/pesosTurma';

const formatar = (n: number | null) => n == null ? '—' : n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function RevisaoNotasSessaoPage() {
    const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const alunoIdFoco = searchParams.get('alunoId');
    const veioDoAluno = searchParams.get('origem') === 'aluno';
    const contextoAluno = searchParams.toString();
    const queryClient = useQueryClient();
    const chamada = useBuscarChamada(sessaoId || '', Boolean(sessaoId));
    const sessao = useBuscarSessaoPorId(sessaoId || '');
    const turma = useBuscarTurmaPorId(turmaId || '');
    const acoesDesabilitadas = turma.data?.ativa !== true;
    const atualizarSessao = useAtualizarSessao();
    const [notas, setNotas] = useState<Record<string, DecisaoNotas>>({});
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const [erroAtualizacao, setErroAtualizacao] = useState('');
    const [erroPesos, setErroPesos] = useState('');
    const [entradas, setEntradas] = useState<Record<string, string>>({});
    const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
    const [salvandoNotas, setSalvandoNotas] = useState<Record<string, boolean>>({});
    const [feedbackPendente, setFeedbackPendente] = useState<Record<string, boolean>>({});
    const [pesosRubricas, setPesosRubricas] = useState<PesoRubricaSessao[]>([]);
    const [rascunhoPesos, setRascunhoPesos] = useState<Record<string, string>>({});
    const [drawerPesosAberto, setDrawerPesosAberto] = useState(false);
    const [carregandoPesos, setCarregandoPesos] = useState(false);
    const [salvandoPesos, setSalvandoPesos] = useState(false);
    const timersFeedback = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const entradasEditadas = useRef(new Set<string>());
    const presentes = chamada.data?.participacoes.filter(p => p.presente) ?? [];
    const pesosTurma = turma.data
        ? normalizarPesosTurmaParaPercentual([
            turma.data.pesoTutor,
            turma.data.pesoAutovaliacao,
            turma.data.pesoAvaliacaoPares,
        ])
        : null;

    useEffect(() => {
        if (!sessaoId || !sessao.data || sessao.data.modeloAvaliacao === 'DIRETA') return;
        let ativo = true;
        setCarregandoPesos(true);
        setErroPesos('');
        avaliacaoService.obterPesosRubricasSessao(sessaoId)
            .then(resultado => {
                if (!ativo) return;
                setPesosRubricas(resultado.criterios);
                setRascunhoPesos(Object.fromEntries(
                    resultado.criterios.map(criterio => [
                        criterio.criterioModeloId,
                        String(criterio.peso).replace('.', ','),
                    ]),
                ));
            })
            .catch(() => {
                if (ativo) setErroPesos('Não foi possível carregar os pesos das rubricas desta sessão.');
            })
            .finally(() => { if (ativo) setCarregandoPesos(false); });
        return () => { ativo = false; };
    }, [sessaoId, sessao.data?.modeloAvaliacao]);

    useEffect(() => {
        if (!sessaoId || chamada.isLoading || !chamada.data) return;
        let ativo = true;
        let requisicaoAtiva = false;
        const carregarNotas = async (inicial: boolean) => {
            if (requisicaoAtiva) return;
            requisicaoAtiva = true;
            if (inicial) setCarregando(true);

            try {
                const resultados = await Promise.all(
                    chamada.data!.participacoes
                        .filter(participacao => participacao.presente)
                        .map(participacao => avaliacaoService.obterDecisaoNotas(sessaoId, participacao.alunoId)),
                );
                if (!ativo) return;

                setNotas(atuais => ({
                    ...atuais,
                    ...Object.fromEntries(resultados.map(nota => [nota.alunoId, nota])),
                }));
                setEntradas(atuais => {
                    const atualizadas = { ...atuais };
                    resultados.forEach(nota => {
                        if (!entradasEditadas.current.has(nota.alunoId)) {
                            atualizadas[nota.alunoId] = nota.notaTutorBase == null
                                ? ''
                                : String(nota.notaTutorBase).replace('.', ',');
                        }
                    });
                    return atualizadas;
                });
                if (inicial) {
                    setFeedbacks(Object.fromEntries(
                        chamada.data!.participacoes.map(participacao => [
                            participacao.alunoId,
                            participacao.feedbackIndividual ?? '',
                        ]),
                    ));
                    setErro('');
                }
                setErroAtualizacao('');
            } catch {
                if (!ativo) return;
                if (inicial) {
                    setErro('Não foi possível carregar as notas. Recarregue a página.');
                } else {
                    setErroAtualizacao('Não foi possível atualizar as notas automaticamente.');
                }
            } finally {
                requisicaoAtiva = false;
                if (ativo && inicial) setCarregando(false);
            }
        };

        void carregarNotas(true);
        const timer = sessao.data?.status === 'EM_ANDAMENTO'
            ? window.setInterval(() => void carregarNotas(false), 5_000)
            : undefined;

        return () => {
            ativo = false;
            if (timer !== undefined) window.clearInterval(timer);
        };
    }, [sessaoId, chamada.data, chamada.isLoading, sessao.data?.status]);

    useEffect(() => {
        const timers = timersFeedback.current;
        return () => { Object.values(timers).forEach(clearTimeout); };
    }, []);

    const invalidarNotas = (alunoId: string) => Promise.all([
        queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho', turmaId] }),
        queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas', turmaId] }),
        queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'aluno', alunoId] }),
    ]);

    const valoresPesos = pesosRubricas.map(criterio => {
        const texto = (rascunhoPesos[criterio.criterioModeloId] ?? '').trim().replace(',', '.');
        if (!/^\d{1,3}(\.\d{1,2})?$/.test(texto)) return null;
        const peso = Number(texto);
        return Number.isFinite(peso) && peso >= 0 && peso <= 100 ? peso : null;
    });
    const somaPesosRubricas = valoresPesos.every(peso => peso !== null)
        ? valoresPesos.reduce<number>((soma, peso) => soma + (peso ?? 0), 0)
        : null;
    const pesosRubricasValidos = valoresPesos.length > 0
        && valoresPesos.every(peso => peso !== null)
        && Math.abs((somaPesosRubricas ?? 0) - 100) < 0.001;

    const salvarPesosRubricas = async () => {
        if (acoesDesabilitadas || !sessaoId || !pesosRubricasValidos) return;
        setSalvandoPesos(true);
        setErro('');
        let pesosSalvos = false;
        try {
            const resultado = await avaliacaoService.atualizarPesosRubricasSessao(
                sessaoId,
                pesosRubricas.map(criterio => ({
                    criterioModeloId: criterio.criterioModeloId,
                    peso: Number((rascunhoPesos[criterio.criterioModeloId] ?? '').replace(',', '.')),
                })),
            );
            pesosSalvos = true;
            setPesosRubricas(resultado.criterios);
            setRascunhoPesos(Object.fromEntries(resultado.criterios.map(criterio => [
                criterio.criterioModeloId,
                String(criterio.peso).replace('.', ','),
            ])));
            setDrawerPesosAberto(false);
            const notasAtualizadas = await Promise.all(presentes.map(async aluno => ({
                alunoId: aluno.alunoId,
                decisao: await avaliacaoService.obterDecisaoNotas(sessaoId, aluno.alunoId),
            })));
            setNotas(atual => ({
                ...atual,
                ...Object.fromEntries(notasAtualizadas.map(item => [item.alunoId, item.decisao])),
            }));
            await Promise.all(presentes.map(aluno => invalidarNotas(aluno.alunoId)));
        } catch {
            setErro(pesosSalvos
                ? 'Os pesos foram salvos, mas não foi possível atualizar as notas exibidas. Recarregue a página.'
                : 'Não foi possível salvar os pesos das rubricas. Tente novamente.');
        } finally {
            setSalvandoPesos(false);
        }
    };

    const salvarNota = async (alunoId: string) => {
        if (acoesDesabilitadas || !sessaoId) return;
        const texto = (entradas[alunoId] ?? '').trim();
        if (!/^\d{1,2}([.,]\d{1,2})?$/.test(texto) || Number(texto.replace(',', '.')) > 10) {
            setErro('Informe uma nota de 0 a 10, com até duas casas decimais.'); return;
        }
        setSalvandoNotas(atual => ({ ...atual, [alunoId]: true }));
        try {
            await avaliacaoService.salvarNotaDireta(sessaoId, alunoId, Number(texto.replace(',', '.')));
            await invalidarNotas(alunoId);
            const resultado = await avaliacaoService.obterDecisaoNotas(sessaoId, alunoId);
            setNotas(atual => ({ ...atual, [alunoId]: resultado }));
            entradasEditadas.current.delete(alunoId);
            setErro('');
        } catch { setErro('Não foi possível salvar a nota. Tente novamente.'); }
        finally { setSalvandoNotas(atual => ({ ...atual, [alunoId]: false })); }
    };

    const alterarFeedback = (alunoId: string, texto: string) => {
        if (acoesDesabilitadas) return;
        setFeedbacks(atual => ({ ...atual, [alunoId]: texto }));
        setErro('');
        clearTimeout(timersFeedback.current[alunoId]);
        setFeedbackPendente(atual => ({ ...atual, [alunoId]: true }));
        if (sessaoId) {
            const timer = setTimeout(() => {
                if (acoesDesabilitadas) return;
                void salvarFeedback(sessaoId, alunoId, { feedbackIndividual: texto.trim() })
                    .then(() => { if (timersFeedback.current[alunoId] === timer) setFeedbackPendente(atual => ({ ...atual, [alunoId]: false })); })
                    .catch(() => setErro('Não foi possível salvar o feedback. Altere o texto para tentar novamente.'));
            }, 800);
            timersFeedback.current[alunoId] = timer;
        }
    };

    const alterar = async (alunoId: string, campo: 'excluirAutoavaliacao' | 'excluirAvaliacaoPares', valor: boolean) => {
        if (acoesDesabilitadas || !sessaoId || !notas[alunoId]) return;
        const anterior = notas[alunoId];
        setSalvando(true); setErro('');
        try {
            const resultado = await avaliacaoService.atualizarDecisaoNotas(sessaoId, alunoId, {
                excluirAutoavaliacao: campo === 'excluirAutoavaliacao' ? valor : anterior.excluirAutoavaliacao,
                excluirAvaliacaoPares: campo === 'excluirAvaliacaoPares' ? valor : anterior.excluirAvaliacaoPares,
            });
            setNotas(atual => ({ ...atual, [alunoId]: resultado }));
            await invalidarNotas(alunoId);
        } catch { setErro('Não foi possível salvar a decisão. Tente novamente.'); }
        finally { setSalvando(false); }
    };

    const concluir = async () => {
        if (acoesDesabilitadas || !sessaoId || !sessao.data) return;
        setSalvando(true); setErro('');
        try {
            if (sessao.data.status !== 'CONCLUIDA') await atualizarSessao.mutateAsync({
                sessao: sessaoId, problema: sessao.data.problemaId,
                dataPlanejada: sessao.data.dataPlanejada.slice(0, 10), status: 'CONCLUIDA',
                autoavaliacao: sessao.data.autoavaliacao, avaliacaoPares: sessao.data.avaliacaoPares,
            });
            localStorage.removeItem(`@avaliacoes_rascunho_${sessaoId}`);
            navigate(alunoIdFoco
                ? `/turmas/${turmaId}/turma/alunos/${encodeURIComponent(alunoIdFoco)}`
                : `/turmas/${turmaId}/sessoes`);
        } catch { setErro('Não foi possível concluir a sessão. Tente novamente.'); }
        finally { setSalvando(false); }
    };

    const semNota = presentes.some(p => {
        const nota = notas[p.alunoId];
        const texto = entradas[p.alunoId] ?? '';
        const notaAlterada = sessao.data?.modeloAvaliacao === 'DIRETA' &&
            (!texto.trim() || !/^\d{1,2}([.,]\d{1,2})?$/.test(texto.trim()) ||
                Number(texto.replace(',', '.')) !== nota?.notaTutorBase || Boolean(salvandoNotas[p.alunoId]));
        return notaAlterada || nota?.notaTutor == null ||
            Boolean(sessao.data?.modeloAvaliacao !== 'DIRETA' && nota.papelNome && nota.bonusPapelMaximo && nota.bonusPapelMaximo > 0 &&
                nota.nivelAvaliacaoPapel == null);
    });
    return <Container maxWidth="md" sx={{ py: 3 }}>
        <AppScreenHeader
            title="Revisão de notas"
            onBack={() => {
                if (sessao.data?.modeloAvaliacao === 'DIRETA' && veioDoAluno && alunoIdFoco) {
                    navigate(`/turmas/${turmaId}/turma/alunos/${encodeURIComponent(alunoIdFoco)}`);
                    return;
                }
                navigate(`${sessao.data?.modeloAvaliacao === 'DIRETA'
                    ? `/turmas/${turmaId}/sessoes/${sessaoId}/chamada`
                    : `/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao`}${contextoAluno ? `?${contextoAluno}` : ''}`);
            }}
        />
        {turma.error instanceof Error && (
            <Alert severity="error" sx={{ mb: 2 }}>
                Não foi possível verificar se a turma está ativa. As alterações estão bloqueadas. {turma.error.message}
            </Alert>
        )}
        {turma.data && !turma.data.ativa && (
            <Alert severity="info" sx={{ mb: 2 }}>Turma inativa: edição e conclusão de avaliações desabilitadas.</Alert>
        )}
        <Typography sx={{ my: 2 }}>Escolha quais avaliações considerar. O peso das notas desmarcadas passa integralmente para o tutor.</Typography>
        {sessao.data && sessao.data.modeloAvaliacao !== 'DIRETA' && <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
            <Button
                variant="outlined"
                startIcon={<TuneIcon />}
                disabled={acoesDesabilitadas || carregandoPesos || Boolean(erro || erroPesos)}
                onClick={() => setDrawerPesosAberto(true)}
            >
                Pesos das rubricas
            </Button>
        </Box>}
        {(erro || erroPesos || chamada.isError || sessao.isError) && <Alert severity="error" sx={{ mb: 2 }}>{erro || erroPesos || 'Não foi possível carregar a sessão ou a chamada.'}</Alert>}
        {erroAtualizacao && <Alert severity="warning" sx={{ mb: 2 }}>{erroAtualizacao}</Alert>}
        <Drawer anchor="right" open={drawerPesosAberto} onClose={() => {
            if (!salvandoPesos) setDrawerPesosAberto(false);
        }}>
            <Box sx={{ width: { xs: '100vw', sm: 420 }, maxWidth: '100vw', p: { xs: 2.5, sm: 3 } }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                    <Typography variant="h6" fontWeight={700}>Distribuição das rubricas</Typography>
                    <IconButton aria-label="Fechar pesos das rubricas" onClick={() => setDrawerPesosAberto(false)} disabled={salvandoPesos}>
                        <CloseIcon />
                    </IconButton>
                </Stack>
                <Typography color="text.secondary" variant="body2" sx={{ mb: 2.5 }}>
                    Ajuste a importância de cada critério nesta sessão. A configuração da turma não será alterada.
                </Typography>
                {turma.data && pesosTurma && <Paper variant="outlined" sx={{ p: 2, mb: 2.5, borderRadius: 2.5 }}>
                    <Typography fontWeight={700} sx={{ mb: 0.5 }}>Pesos definidos na turma</Typography>
                    <Typography color="text.secondary" variant="body2" sx={{ mb: 1.5 }}>
                        Somente visualização. Para alterá-los, edite as configurações da turma.
                    </Typography>
                    <Stack spacing={1}>
                        {[
                            { label: 'Nota do tutor', peso: pesosTurma[0] },
                            { label: 'Autoavaliação', peso: pesosTurma[1] },
                            { label: 'Avaliação por pares', peso: pesosTurma[2] },
                        ].map(({ label, peso }) => <Stack key={label} direction="row" justifyContent="space-between">
                            <Typography variant="body2">{label}</Typography>
                            <Typography variant="body2" fontWeight={700}>
                                {peso.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%
                            </Typography>
                        </Stack>)}
                    </Stack>
                </Paper>}
                {(erro || erroPesos) && <Alert severity="error" sx={{ mb: 2 }}>{erro || erroPesos}</Alert>}
                {carregandoPesos ? <CircularProgress /> : pesosRubricas.length === 0 ? (
                    <Alert severity="info">Não há rubricas configuradas para esta sessão.</Alert>
                ) : <Stack spacing={2}>
                    {pesosRubricas.map(criterio => {
                        const valor = valoresPesos[pesosRubricas.indexOf(criterio)];
                        return <Paper key={criterio.criterioModeloId} variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
                            <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
                                <Typography fontWeight={600}>{criterio.nome}</Typography>
                                <TextField
                                    size="small"
                                    type="text"
                                    label="Peso (%)"
                                    value={rascunhoPesos[criterio.criterioModeloId] ?? ''}
                                    disabled={acoesDesabilitadas}
                                    onChange={evento => {
                                        setRascunhoPesos(atual => ({
                                            ...atual,
                                            [criterio.criterioModeloId]: evento.target.value,
                                        }));
                                        setErro('');
                                    }}
                                    slotProps={{ htmlInput: { inputMode: 'decimal', 'aria-label': `Peso de ${criterio.nome}` } }}
                                    sx={{ width: 120 }}
                                />
                            </Stack>
                            <LinearProgress
                                variant="determinate"
                                value={valor ?? 0}
                                sx={{ mt: 1.5, height: 6, borderRadius: 3 }}
                            />
                        </Paper>;
                    })}
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Typography fontWeight={600}>Total distribuído</Typography>
                            <Typography
                                fontWeight={700}
                                color={pesosRubricasValidos ? 'success.main' : 'error.main'}
                            >
                                {somaPesosRubricas === null ? '—' : `${somaPesosRubricas.toLocaleString('pt-BR')}%`}
                            </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                            A soma dos pesos deve ser exatamente 100%.
                        </Typography>
                    </Paper>
                    <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ pt: 1 }}>
                        <Button
                            onClick={() => {
                                setRascunhoPesos(Object.fromEntries(pesosRubricas.map(criterio => [
                                    criterio.criterioModeloId,
                                    String(criterio.peso).replace('.', ','),
                                ])));
                                setDrawerPesosAberto(false);
                            }}
                            disabled={salvandoPesos}
                        >
                            Cancelar
                        </Button>
                        <Button
                            variant="contained"
                            onClick={() => void salvarPesosRubricas()}
                            disabled={acoesDesabilitadas || !pesosRubricasValidos || salvandoPesos || carregandoPesos}
                        >
                            {salvandoPesos ? 'Salvando...' : 'Salvar pesos'}
                        </Button>
                    </Stack>
                </Stack>}
            </Box>
        </Drawer>
        {chamada.isLoading || sessao.isLoading || turma.isLoading || carregando ? <CircularProgress /> : <>
            {semNota && <Alert severity="warning" sx={{ mb: 2 }}>Avalie todos os alunos presentes antes de concluir.</Alert>}
            <Stack spacing={2}>{presentes.map(aluno => {
                const nota = notas[aluno.alunoId];
                if (!nota) return null;
                return <Paper key={aluno.alunoId} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                    <Stack spacing={1.5}>
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                        <Avatar src={aluno.fotoPerfilUrl || undefined} sx={{ width: 52, height: 52 }}>{aluno.nome.charAt(0)}</Avatar>
                        <Typography variant="h6">{aluno.nome}</Typography>
                    </Stack>
                    {sessao.data?.modeloAvaliacao === 'DIRETA' ? <Box sx={{ mb: 1 }}>
                        <TextField label="Nota do tutor (0 a 10)" size="small" value={entradas[aluno.alunoId] ?? ''} disabled={acoesDesabilitadas}
                            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                            onChange={e => {
                                entradasEditadas.current.add(aluno.alunoId);
                                setEntradas(atual => ({ ...atual, [aluno.alunoId]: e.target.value }));
                                setErro('');
                            }}
                            onBlur={() => {
                                const texto = (entradas[aluno.alunoId] ?? '').trim();
                                if (texto && Number(texto.replace(',', '.')) !== nota.notaTutorBase) {
                                    void salvarNota(aluno.alunoId);
                                } else {
                                    entradasEditadas.current.delete(aluno.alunoId);
                                }
                            }}
                            helperText={salvandoNotas[aluno.alunoId] ? 'Salvando...' : 'Digite a nota de 0 a 10.'} />
                        <Typography>Nota final da sessão: {formatar(nota.notaSessaoFinal)}</Typography>
                    </Box> : <Typography>
                        Tutor: {formatar(nota.notaTutorBase ?? nota.notaTutor)}
                        {nota.papelNome && <> · {nota.papelNome}: +{formatar(nota.bonusPapel)} de {formatar(nota.bonusPapelMaximo)}</>}
                        {' '}· Nota final: {formatar(nota.notaSessaoFinal)}
                    </Typography>}
                    {sessao.data?.autoavaliacao && <FormControlLabel
                        sx={{
                            width: '100%', m: 0, px: 1, py: 0.5,
                            bgcolor: !nota.excluirAutoavaliacao ? 'action.selected' : 'background.paper',
                            transition: 'background-color 150ms ease',
                            '&:hover': { bgcolor: 'action.hover' },
                        }}
                        control={<Checkbox size="small" checked={!nota.excluirAutoavaliacao} disabled={salvando || acoesDesabilitadas} sx={{ p: 0.75 }} onChange={e => void alterar(aluno.alunoId, 'excluirAutoavaliacao', !e.target.checked)} />}
                        label={<Typography variant="body2" sx={{ fontWeight: !nota.excluirAutoavaliacao ? 600 : 400 }}>
                            Considerar autoavaliação: {formatar(nota.notaAutoavaliacao)}
                        </Typography>}
                    />}
                    {sessao.data?.avaliacaoPares && <FormControlLabel
                        sx={{
                            width: '100%', m: 0, px: 1, py: 0.5,
                            bgcolor: !nota.excluirAvaliacaoPares ? 'action.selected' : 'background.paper',
                            transition: 'background-color 150ms ease',
                            '&:hover': { bgcolor: 'action.hover' },
                        }}
                        control={<Checkbox size="small" checked={!nota.excluirAvaliacaoPares} disabled={salvando || acoesDesabilitadas} sx={{ p: 0.75 }} onChange={e => void alterar(aluno.alunoId, 'excluirAvaliacaoPares', !e.target.checked)} />}
                        label={<Typography variant="body2" sx={{ fontWeight: !nota.excluirAvaliacaoPares ? 600 : 400 }}>
                            Considerar avaliação em pares: {formatar(nota.notaAvaliacaoPares)}
                        </Typography>}
                    />}
                    {sessao.data?.autoavaliacao && <Box sx={{ mt: 1 }}>
                        <Typography variant="subtitle2">Justificativa da autoavaliação</Typography>
                        <Box sx={{ mt: 0.75, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                            <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                                {nota.justificativaAutoavaliacao?.trim() || 'Sem justificativa informada.'}
                            </Typography>
                        </Box>
                    </Box>}
                    {sessao.data?.modeloAvaliacao === 'DIRETA' && <TextField fullWidth multiline minRows={2} maxRows={4} size="small" label="Feedback individual" disabled={acoesDesabilitadas} sx={{ mt: 1 }}
                        value={feedbacks[aluno.alunoId] ?? ''} onChange={e => alterarFeedback(aluno.alunoId, e.target.value)}
                        placeholder="Registre um comentário sobre o desempenho deste aluno." />}
                    {sessao.data?.modeloAvaliacao !== 'DIRETA' && <Button onClick={() => navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao?alunoId=${encodeURIComponent(aluno.alunoId)}`)}>Revisar notas</Button>}
                    </Stack>
                </Paper>;
            })}</Stack>
            <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', mt: 3 }}>
                <Button
                    variant="contained"
                    sx={{ width: { xs: '100%', sm: 'auto' }, minWidth: { sm: 320 }, px: { sm: 4 }, py: 1.15 }}
                    disabled={acoesDesabilitadas || salvando || !sessaoId || !sessao.data || semNota || Object.values(feedbackPendente).some(Boolean) || Boolean(erro) || chamada.isError || sessao.isError}
                    onClick={() => void concluir()}
                >
                    Confirmar notas e concluir sessão
                </Button>
            </Box>
        </>}
    </Container>;
}
