import { useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, Checkbox, CircularProgress, Container, FormControlLabel, Paper, Stack, TextField, Typography } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useAtualizarSessao } from '../../../shared/hooks/update/useAtualizarSessao';
import { avaliacaoService, type DecisaoNotas } from '../../../shared/services/avaliacaoService';
import { salvarFeedback } from '../../../shared/services/feedbackIndividualService';
import { useQueryClient } from '@tanstack/react-query';

const formatar = (n: number | null) => n == null ? '—' : n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function RevisaoNotasSessaoPage() {
    const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const chamada = useBuscarChamada(sessaoId || '', Boolean(sessaoId));
    const sessao = useBuscarSessaoPorId(sessaoId || '');
    const atualizarSessao = useAtualizarSessao();
    const [notas, setNotas] = useState<Record<string, DecisaoNotas>>({});
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const [entradas, setEntradas] = useState<Record<string, string>>({});
    const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
    const [salvandoNotas, setSalvandoNotas] = useState<Record<string, boolean>>({});
    const [feedbackPendente, setFeedbackPendente] = useState<Record<string, boolean>>({});
    const timersFeedback = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const presentes = chamada.data?.participacoes.filter(p => p.presente) ?? [];

    useEffect(() => {
        if (!sessaoId || chamada.isLoading || !chamada.data) return;
        let ativo = true;
        setCarregando(true);
        Promise.all(chamada.data.participacoes.filter(p => p.presente).map(p => avaliacaoService.obterDecisaoNotas(sessaoId, p.alunoId)))
            .then(resultados => { if (ativo) {
                setNotas(Object.fromEntries(resultados.map(n => [n.alunoId, n])));
                setEntradas(Object.fromEntries(resultados.map(n => [n.alunoId, n.notaTutorBase == null ? '' : String(n.notaTutorBase).replace('.', ',')])));
                setFeedbacks(Object.fromEntries(chamada.data!.participacoes.map(p => [p.alunoId, p.feedbackIndividual ?? ''])));
                setErro('');
            } })
            .catch(() => { if (ativo) setErro('Não foi possível carregar as notas. Recarregue a página.'); })
            .finally(() => { if (ativo) setCarregando(false); });
        return () => { ativo = false; };
    }, [sessaoId, chamada.data, chamada.isLoading]);

    useEffect(() => {
        const timers = timersFeedback.current;
        return () => { Object.values(timers).forEach(clearTimeout); };
    }, []);

    const invalidarNotas = (alunoId: string) => Promise.all([
        queryClient.invalidateQueries({ queryKey: ['turmas', 'historico-desempenho', turmaId] }),
        queryClient.invalidateQueries({ queryKey: ['turmas', 'metricas', turmaId] }),
        queryClient.invalidateQueries({ queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'aluno', alunoId] }),
    ]);

    const salvarNota = async (alunoId: string) => {
        if (!sessaoId) return;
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
            setErro('');
        } catch { setErro('Não foi possível salvar a nota. Tente novamente.'); }
        finally { setSalvandoNotas(atual => ({ ...atual, [alunoId]: false })); }
    };

    const alterarFeedback = (alunoId: string, texto: string) => {
        setFeedbacks(atual => ({ ...atual, [alunoId]: texto }));
        setErro('');
        clearTimeout(timersFeedback.current[alunoId]);
        setFeedbackPendente(atual => ({ ...atual, [alunoId]: true }));
        if (sessaoId) {
            const timer = setTimeout(() => {
                void salvarFeedback(sessaoId, alunoId, { feedbackIndividual: texto.trim() })
                    .then(() => { if (timersFeedback.current[alunoId] === timer) setFeedbackPendente(atual => ({ ...atual, [alunoId]: false })); })
                    .catch(() => setErro('Não foi possível salvar o feedback. Altere o texto para tentar novamente.'));
            }, 800);
            timersFeedback.current[alunoId] = timer;
        }
    };

    const alterar = async (alunoId: string, campo: 'excluirAutoavaliacao' | 'excluirAvaliacaoPares', valor: boolean) => {
        if (!sessaoId || !notas[alunoId]) return;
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
        if (!sessaoId || !sessao.data) return;
        setSalvando(true); setErro('');
        try {
            if (sessao.data.status !== 'CONCLUIDA') await atualizarSessao.mutateAsync({
                sessao: sessaoId, problema: sessao.data.problemaId,
                dataPlanejada: sessao.data.dataPlanejada.slice(0, 10), status: 'CONCLUIDA',
                autoavaliacao: sessao.data.autoavaliacao, avaliacaoPares: sessao.data.avaliacaoPares,
            });
            localStorage.removeItem(`@avaliacoes_rascunho_${sessaoId}`);
            navigate(`/turmas/${turmaId}/sessoes`);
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
        <AppScreenHeader title="Revisão de notas" onBack={() => navigate(sessao.data?.modeloAvaliacao === 'DIRETA' ? `/turmas/${turmaId}/sessoes/${sessaoId}/chamada` : `/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao`)} />
        <Typography sx={{ my: 2 }}>Escolha quais avaliações considerar. O peso das notas desmarcadas passa integralmente para o tutor.</Typography>
        {(erro || chamada.isError || sessao.isError) && <Alert severity="error" sx={{ mb: 2 }}>{erro || 'Não foi possível carregar a sessão ou a chamada.'}</Alert>}
        {chamada.isLoading || sessao.isLoading || carregando ? <CircularProgress /> : <>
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
                        <TextField label="Nota do tutor (0 a 10)" size="small" value={entradas[aluno.alunoId] ?? ''}
                            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                            onChange={e => { setEntradas(atual => ({ ...atual, [aluno.alunoId]: e.target.value })); setErro(''); }}
                            onBlur={() => {
                                const texto = (entradas[aluno.alunoId] ?? '').trim();
                                if (texto && Number(texto.replace(',', '.')) !== nota.notaTutorBase) void salvarNota(aluno.alunoId);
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
                            width: '100%', m: 0, px: 1, py: 0.5, border: '1px solid',
                            borderColor: !nota.excluirAutoavaliacao ? 'primary.main' : 'divider',
                            borderRadius: 2,
                            bgcolor: !nota.excluirAutoavaliacao ? 'action.selected' : 'background.paper',
                            transition: 'background-color 150ms ease, border-color 150ms ease',
                            '&:hover': { bgcolor: 'action.hover' },
                        }}
                        control={<Checkbox size="small" checked={!nota.excluirAutoavaliacao} disabled={salvando} sx={{ p: 0.75 }} onChange={e => void alterar(aluno.alunoId, 'excluirAutoavaliacao', !e.target.checked)} />}
                        label={<Typography variant="body2" sx={{ fontWeight: !nota.excluirAutoavaliacao ? 600 : 400 }}>
                            Considerar autoavaliação: {formatar(nota.notaAutoavaliacao)}
                        </Typography>}
                    />}
                    {sessao.data?.avaliacaoPares && <FormControlLabel
                        sx={{
                            width: '100%', m: 0, px: 1, py: 0.5, border: '1px solid',
                            borderColor: !nota.excluirAvaliacaoPares ? 'primary.main' : 'divider',
                            borderRadius: 2,
                            bgcolor: !nota.excluirAvaliacaoPares ? 'action.selected' : 'background.paper',
                            transition: 'background-color 150ms ease, border-color 150ms ease',
                            '&:hover': { bgcolor: 'action.hover' },
                        }}
                        control={<Checkbox size="small" checked={!nota.excluirAvaliacaoPares} disabled={salvando} sx={{ p: 0.75 }} onChange={e => void alterar(aluno.alunoId, 'excluirAvaliacaoPares', !e.target.checked)} />}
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
                    {sessao.data?.modeloAvaliacao === 'DIRETA' && <TextField fullWidth multiline minRows={2} maxRows={4} size="small" label="Feedback individual" sx={{ mt: 1 }}
                        value={feedbacks[aluno.alunoId] ?? ''} onChange={e => alterarFeedback(aluno.alunoId, e.target.value)}
                        placeholder="Registre um comentário sobre o desempenho deste aluno." />}
                    {sessao.data?.modeloAvaliacao !== 'DIRETA' && <Button onClick={() => navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao?alunoId=${encodeURIComponent(aluno.alunoId)}`)}>Revisar rubricas</Button>}
                    </Stack>
                </Paper>;
            })}</Stack>
            <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%', mt: 3 }}>
                <Button
                    variant="contained"
                    sx={{ width: { xs: '100%', sm: 'auto' }, minWidth: { sm: 320 }, px: { sm: 4 }, py: 1.15 }}
                    disabled={salvando || semNota || Object.values(feedbackPendente).some(Boolean) || Boolean(erro) || chamada.isError || sessao.isError}
                    onClick={() => void concluir()}
                >
                    Confirmar notas e concluir sessão
                </Button>
            </Box>
        </>}
    </Container>;
}
