import { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, CircularProgress, Container, FormControlLabel, Paper, Stack, Typography } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarSessaoPorId } from '../../../shared/hooks/query/useBuscarSessaoPorId';
import { useAtualizarSessao } from '../../../shared/hooks/update/useAtualizarSessao';
import { avaliacaoService, type DecisaoNotas } from '../../../shared/services/avaliacaoService';

const formatar = (n: number | null) => n == null ? '—' : n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function RevisaoNotasSessaoPage() {
    const { turmaId, sessaoId } = useParams<{ turmaId: string; sessaoId: string }>();
    const navigate = useNavigate();
    const chamada = useBuscarChamada(sessaoId || '', Boolean(sessaoId));
    const sessao = useBuscarSessaoPorId(sessaoId || '');
    const atualizarSessao = useAtualizarSessao();
    const [notas, setNotas] = useState<Record<string, DecisaoNotas>>({});
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const presentes = chamada.data?.participacoes.filter(p => p.presente) ?? [];

    useEffect(() => {
        if (!sessaoId || chamada.isLoading || !chamada.data) return;
        let ativo = true;
        setCarregando(true);
        Promise.all(chamada.data.participacoes.filter(p => p.presente).map(p => avaliacaoService.obterDecisaoNotas(sessaoId, p.alunoId)))
            .then(resultados => { if (ativo) { setNotas(Object.fromEntries(resultados.map(n => [n.alunoId, n]))); setErro(''); } })
            .catch(() => { if (ativo) setErro('Não foi possível carregar as notas. Recarregue a página.'); })
            .finally(() => { if (ativo) setCarregando(false); });
        return () => { ativo = false; };
    }, [sessaoId, chamada.data, chamada.isLoading]);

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
        return nota?.notaTutor == null ||
            Boolean(nota.papelNome && nota.bonusPapelMaximo && nota.bonusPapelMaximo > 0 &&
                nota.nivelAvaliacaoPapel == null);
    });
    return <Container maxWidth="md" sx={{ py: 3 }}>
        <AppScreenHeader title="Revisão de notas" onBack={() => navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao`)} />
        <Typography sx={{ my: 2 }}>Escolha quais avaliações considerar. O peso das notas desmarcadas passa integralmente para o tutor.</Typography>
        {(erro || chamada.isError || sessao.isError) && <Alert severity="error" sx={{ mb: 2 }}>{erro || 'Não foi possível carregar a sessão ou a chamada.'}</Alert>}
        {chamada.isLoading || sessao.isLoading || carregando ? <CircularProgress /> : <>
            {semNota && <Alert severity="warning" sx={{ mb: 2 }}>Avalie todos os alunos presentes antes de concluir.</Alert>}
            <Stack spacing={2}>{presentes.map(aluno => {
                const nota = notas[aluno.alunoId];
                if (!nota) return null;
                return <Paper key={aluno.alunoId} variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="h6">{aluno.nome}</Typography>
                    <Typography>
                        Tutor: {formatar(nota.notaTutorBase ?? nota.notaTutor)}
                        {nota.papelNome && <> · {nota.papelNome}: +{formatar(nota.bonusPapel)} de {formatar(nota.bonusPapelMaximo)}</>}
                        {' '}· Nota final: {formatar(nota.notaSessaoFinal)}
                    </Typography>
                    {sessao.data?.autoavaliacao && <FormControlLabel control={<Checkbox checked={!nota.excluirAutoavaliacao} disabled={salvando} onChange={e => void alterar(aluno.alunoId, 'excluirAutoavaliacao', !e.target.checked)} />} label={`Considerar autoavaliação: ${formatar(nota.notaAutoavaliacao)}`} />}
                    {sessao.data?.avaliacaoPares && <FormControlLabel control={<Checkbox checked={!nota.excluirAvaliacaoPares} disabled={salvando} onChange={e => void alterar(aluno.alunoId, 'excluirAvaliacaoPares', !e.target.checked)} />} label={`Considerar avaliação em pares: ${formatar(nota.notaAvaliacaoPares)}`} />}
                    <Button onClick={() => navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao?alunoId=${encodeURIComponent(aluno.alunoId)}`)}>Revisar rubricas</Button>
                </Paper>;
            })}</Stack>
            <Button variant="contained" sx={{ mt: 3 }} disabled={salvando || semNota || Boolean(erro) || chamada.isError || sessao.isError} onClick={() => void concluir()}>Confirmar notas e concluir sessão</Button>
        </>}
    </Container>;
}
