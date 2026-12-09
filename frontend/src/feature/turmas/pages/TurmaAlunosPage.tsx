import { useState, useMemo } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Snackbar,
    Stack,
    Typography,
    IconButton,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueries, useQueryClient } from '@tanstack/react-query';

// Hooks do TanStack Query
import { useBuscarAlunosDaTurma } from '../../../shared/hooks/query/useBuscarAlunosDaTurma';
import { useExpulsarAluno } from '../../../shared/hooks/delete/useExpulsarAluno';
import { useBuscarConfiguracaoAvaliacao } from '../../../shared/hooks/query/useBuscarConfiguracaoAvaliacao';
import { useBuscarTodasSessoesDaTurma } from '../../../shared/hooks/query/useBuscarTodasSessoesDaTurma';
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useBuscarHistoricoDesempenho } from '../hooks/useBuscarHistoricoDesempenho';

import { type AlunoTurmaResponse } from '../../../shared/services/inscricaoService';
import { chamadaService, type ItemChamadaResponse } from '../../../shared/services/chamadaService';
import { avaliacaoService } from '../../../shared/services/avaliacaoService';

import HistoricoAluno, { type DesempenhoSessaoAluno, type GrupoHistoricoAluno } from '../components/HistoricoAluno';
import './SalaGeralPage.css';
import '../components/HistoricoAluno.css';
import { TurmaNavegacao } from '../components/TurmaNavegacao';
import GerarRelatorioDialog from '../components/GerarRelatorioDialog';
import AlunoCard from '../../../shared/components/AlunoCard';
import PaginationComponent from '../../../shared/components/PaginationComponent';

export default function TurmaAlunosPage() {
    const { turmaId, alunoId } = useParams<{ turmaId: string; alunoId?: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [paginaAtual, setPaginaAtual] = useState(0);
    const [tamanhoPagina] = useState(10);

    const { data: alunosData, isLoading: carregandoAlunos, error: erroAlunos } = useBuscarAlunosDaTurma(turmaId || '', paginaAtual, tamanhoPagina, true);
    const { data: sessoes, isLoading: carregandoSessoes, isFetching: atualizandoSessoes, error: erroSessoes } = useBuscarTodasSessoesDaTurma(turmaId || '');
    const { data: turma, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(turmaId || '');
    const { data: criterios, error: erroCriterios } = useBuscarConfiguracaoAvaliacao(turmaId || '');
    const historico = useBuscarHistoricoDesempenho(turmaId || '', Boolean(alunoId));

    const expulsarMutation = useExpulsarAluno();

    const carregando = carregandoAlunos || carregandoSessoes || carregandoTurma;
    const erroObj = erroAlunos || erroSessoes || erroTurma;
    const acoesDesabilitadas = turma?.ativa !== true;
    const erro = erroObj instanceof Error ? erroObj.message : erroObj ? 'Ocorreu um erro ao carregar os dados da turma.' : null;

    const totalPaginas = alunosData?.totalPages ?? 0;
    const totalAlunos = alunosData?.totalElements ?? 0;
    const alunos = alunosData?.content ?? [];

    const sessoesConcluidas = useMemo(() => {
        return sessoes?.filter((sessao) => sessao.status === 'CONCLUIDA') || [];
    }, [sessoes]);

    const chamadas = useQueries({
        queries: sessoesConcluidas.map(sessao => ({
            queryKey: ['chamadas', 'detalhes', sessao.id],
            queryFn: () => chamadaService.obterChamada(sessao.id),
        })),
    });
    const chamadasPorSessao = Object.fromEntries(chamadas.flatMap((consulta, indice) =>
        consulta.data ? [[sessoesConcluidas[indice].id, consulta.data] as const] : []));

    const [alunoParaRemover, setAlunoParaRemover] = useState<AlunoTurmaResponse | null>(null);
    const [relatorioAberto, setRelatorioAberto] = useState(false);

    const [aviso, setAviso] = useState<{
        mensagem: string;
        severidade: 'success' | 'info' | 'error';
    } | null>(null);

    // Cálculo reativo dos resumos dos alunos baseado nos dados de chamada do TanStack Query
    const resumosAlunos = useMemo(() => {
        return Object.fromEntries(
            [...new Set([...alunos.map(aluno => aluno.id), ...(alunoId ? [alunoId] : [])])].map((id) => {
                const participacoes = Object.values(chamadasPorSessao)
                    .map((chamada) => chamada.participacoes.find((item) => item.alunoId === id && item.participacaoId))
                    .filter((item): item is ItemChamadaResponse => item !== undefined);

                const papeis = participacoes.reduce<Record<string, number>>(
                    (contagens, participacao) => {
                        if (participacao.presente && participacao.papelNome) {
                            contagens[participacao.papelNome] = (contagens[participacao.papelNome] ?? 0) + 1;
                        }
                        return contagens;
                    },
                    {}
                );

                return [
                    id,
                    {
                        presencas: participacoes.filter((p) => p.presente).length,
                        sessoesConsideradas: participacoes.length,
                        papeis,
                    },
                ];
            })
        );
    }, [alunos, alunoId, chamadasPorSessao]);

    const historicoAluno = historico.data?.alunos.find(aluno => aluno.alunoId === alunoId);
    const participacaoAluno = Object.values(chamadasPorSessao)
        .flatMap(chamada => chamada.participacoes).find(item => item.alunoId === alunoId);
    const alunoSelecionado = alunos.find(aluno => aluno.id === alunoId) ?? (historicoAluno ? {
        id: historicoAluno.alunoId,
        nome: historicoAluno.nome,
        matricula: historicoAluno.matricula,
        inscricaoAtiva: historicoAluno.inscricaoAtiva,
        fotoPerfilUrl: participacaoAluno?.fotoPerfilUrl ?? null,
    } : undefined);
    const notasPorSessao = new Map(historicoAluno?.notasDaTurma.historico.map(nota => [nota.sessaoId, nota]));
    const sessoesDoAluno = sessoesConcluidas.flatMap(sessao => {
        const participacao = chamadasPorSessao[sessao.id]?.participacoes.find(item => item.alunoId === alunoId);
        const notaConsolidada = notasPorSessao.get(sessao.id);
        return participacao?.participacaoId && notaConsolidada ? [{ sessao, participacao, notaConsolidada }] : [];
    }).sort((a, b) => a.sessao.dataPlanejada.localeCompare(b.sessao.dataPlanejada));
    const sessoesPresentes = sessoesDoAluno.filter(item => item.participacao.presente);
    const avaliacoes = useQueries({
        queries: sessoesPresentes.map(({ sessao }) => ({
            queryKey: ['avaliacoes', 'detalhes', 'sessao', sessao.id, 'aluno', alunoId],
            queryFn: () => avaliacaoService.obterAvaliacao(sessao.id, alunoId || ''),
            staleTime: 0,
        })),
    });
    const avaliacoesPorSessao = new Map(sessoesPresentes.map(({ sessao }, indice) => [sessao.id, avaliacoes[indice]]));
    const desempenhoAluno: DesempenhoSessaoAluno[] = sessoesDoAluno.map(item => {
        const consulta = avaliacoesPorSessao.get(item.sessao.id);
        return {
            ...item,
            avaliacao: consulta?.data ?? null,
            carregandoAvaliacao: consulta?.isPending ?? false,
            erroAvaliacao: item.participacao.presente && Boolean(consulta?.isError || erroCriterios),
        };
    });

    const taxaFrequencia = (aluno: AlunoTurmaResponse): number | null => {
        const resumo = resumosAlunos[aluno.id];
        return !erroResumo && !carregandoResumo && resumo && resumo.sessoesConsideradas > 0
            ? Math.round((resumo.presencas / resumo.sessoesConsideradas) * 100)
            : null;
    };

    const desempenhoPorProblema: GrupoHistoricoAluno[] = historicoAluno?.problemas.flatMap(problema => {
        const sessoes = desempenhoAluno.filter(item => item.sessao.problemaId === problema.problemaId);
        return sessoes.length ? [{
            problemaId: problema.problemaId,
            nome: problema.tituloProblema,
            mediaFinal: problema.notas.resumo.mediaFinal,
            sessoes,
        }] : [];
    }).sort((a, b) => a.sessoes[0].sessao.dataPlanejada.localeCompare(b.sessoes[0].sessao.dataPlanejada)) ?? [];
    const mediaGeral = historicoAluno?.notasDaTurma.resumo.mediaFinal ?? null;

    const contarPapeisDoAluno = (aluno: AlunoTurmaResponse): string[] => {
        const papeis = resumosAlunos[aluno.id]?.papeis ?? {};
        return Object.entries(papeis)
            .sort(([, totalA], [, totalB]) => totalB - totalA)
            .map(([papel, total]) => `${papel}: ${total}x`);
    };

    const abrirDetalhes = (aluno: AlunoTurmaResponse) => {
        navigate(`/turmas/${turmaId}/turma/alunos/${aluno.id}`);
    };

    const confirmarRemocao = async () => {
        if (!turmaId || !alunoParaRemover || acoesDesabilitadas) return;
        try {
            await expulsarMutation.mutateAsync({ turmaId, alunoId: alunoParaRemover.id });
            await queryClient.invalidateQueries({ queryKey: ['alunos-turma', turmaId] });

            setAviso({
                mensagem: `${alunoParaRemover.nome} foi removido da turma.`,
                severidade: 'success',
            });
            setAlunoParaRemover(null);
        } catch (error) {
            setAviso({
                mensagem: error instanceof Error ? error.message : 'Não foi possível remover o aluno da turma.',
                severidade: 'error',
            });
        }
    };

    const carregandoResumo = chamadas.some(consulta => consulta.isPending || consulta.isFetching);
    const erroResumo = chamadas.some(consulta => consulta.isError)
        ? 'Não foi possível carregar a presença e as funções dos alunos.' : undefined;
    const carregandoHistorico = historico.isPending || historico.isFetching || atualizandoSessoes || carregandoResumo;
    const historicoIncompleto = historicoAluno?.notasDaTurma.historico.some(
        nota => !sessoesDoAluno.some(item => item.sessao.id === nota.sessaoId),
    );
    const erroHistorico = historico.isError
        ? 'Não foi possível carregar as notas do histórico. Tente novamente.'
        : erroResumo ?? (historicoIncompleto ? 'Não foi possível carregar todas as sessões do histórico. Atualize a página.' : '');

    return (
        <div className="sala">
            <div className="sala__conteudo">
                <TurmaNavegacao turmaId={turmaId} />

                {carregando && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                        <CircularProgress aria-label="Carregando alunos da turma" />
                    </Box>
                )}

                {erro && !carregando && (
                    <Alert severity="error" sx={{ mt: 3 }}>
                        {erro}
                    </Alert>
                )}

                {!carregando && !erro && (
                    <>
                        {alunoId ? (
                            <Box sx={{ mt: 3 }}>
                                <IconButton
                                    aria-label="Voltar para a lista de alunos"
                                    onClick={() => navigate(`/turmas/${turmaId}/turma`)}
                                    color="primary"
                                    sx={{ mb: 1 }}
                                >
                                    <ArrowBackIcon />
                                </IconButton>
                                {alunoSelecionado ? (
                                    <HistoricoAluno
                                        aluno={alunoSelecionado}
                                        frequencia={taxaFrequencia(alunoSelecionado)}
                                        media={mediaGeral}
                                        todasSessoes={sessoes ?? []}
                                        grupos={desempenhoPorProblema}
                                        criterios={criterios ?? []}
                                        carregando={carregandoHistorico}
                                        erro={erroHistorico}
                                        onEditar={(sessaoId) => navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao?alunoId=${encodeURIComponent(alunoId)}&origem=aluno`)}
                                        somenteLeitura={acoesDesabilitadas}
                                    />
                                ) : carregandoHistorico ? (
                                    <CircularProgress aria-label="Carregando histórico" />
                                ) : (
                                    <Alert severity={erroHistorico ? 'error' : 'info'}>{erroHistorico || 'Aluno não encontrado nesta turma.'}</Alert>
                                )}
                            </Box>
                        ) : (
                            <>
                                <Stack
                                    direction={{ xs: 'column', sm: 'row' }}
                                    alignItems={{ xs: 'stretch', sm: 'center' }}
                                    justifyContent="space-between"
                                    gap={2}
                                    sx={{ mt: 3, mb: 2 }}
                                >
                                    <Typography
                                        variant="subtitle2"
                                        sx={{
                                            display: 'inline-flex',
                                            alignSelf: { xs: 'flex-start', sm: 'center' },
                                            px: 1.5,
                                            py: 0.75,
                                            borderRadius: 1,
                                            bgcolor: 'var(--tutoria-fundo-info, #E8F4FC)',
                                            color: 'primary.main',
                                            fontWeight: 700,
                                        }}
                                    >
                                        {totalAlunos} {totalAlunos === 1 ? 'ALUNO' : 'ALUNOS'}
                                    </Typography>
                                    <Button
                                        variant="contained"
                                        startIcon={<DownloadRoundedIcon />}
                                        onClick={() => setRelatorioAberto(true)}
                                        disabled={!turmaId}
                                        sx={{ alignSelf: { xs: 'stretch', sm: 'center' }, textTransform: 'none', fontWeight: 700 }}
                                    >
                                        Exportar notas
                                    </Button>
                                </Stack>

                                {alunos.some(aluno => aluno.inscricaoAtiva === false) && (
                                    <Typography variant="caption" sx={{ display: 'block', mb: 2 }}>
                                        Cards destacados indicam alunos que já saíram da turma.
                                    </Typography>
                                )}
                                {alunos.length === 0 ? (
                                    <Alert severity="info">Nenhum aluno está inscrito nesta turma.</Alert>
                                ) : (
                                    <Box sx={{ width: '100%' }}>
                                        <Box
                                            sx={{
                                                display: 'grid',
                                                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                                                gap: 2,
                                            }}
                                        >
                                            {alunos.map((aluno) => (
                                                <AlunoCard
                                                    key={aluno.id}
                                                    aluno={aluno}
                                                    carregandoResumo={carregandoResumo}
                                                    erroResumo={erroResumo}
                                                    contarPapeisDoAluno={contarPapeisDoAluno}
                                                    taxaFrequencia={taxaFrequencia}
                                                    abrirDetalhes={abrirDetalhes}
                                                    removerAluno={(alunoTurma) => setAlunoParaRemover(alunoTurma)}
                                                    acoesDesabilitadas={acoesDesabilitadas}
                                                    mostraMatricula={true}
                                                />
                                            ))}
                                        </Box>
                                        <PaginationComponent
                                            paginaAtual={paginaAtual}
                                            totalPaginas={totalPaginas}
                                            onChange={setPaginaAtual}
                                        />
                                    </Box>
                                )}
                            </>
                        )}
                    </>
                )}

                <Dialog
                    open={Boolean(alunoParaRemover)}
                    onClose={() => !expulsarMutation.isPending && setAlunoParaRemover(null)}
                    fullWidth
                    maxWidth="xs"
                    aria-labelledby="confirmar-remocao-aluno-titulo"
                >
                    <DialogTitle id="confirmar-remocao-aluno-titulo">Remover aluno da turma?</DialogTitle>
                    <DialogContent>
                        Tem certeza de que deseja remover {alunoParaRemover?.nome} da turma?
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setAlunoParaRemover(null)} disabled={expulsarMutation.isPending}>
                            Cancelar
                        </Button>
                        <Button 
                            onClick={() => void confirmarRemocao()} 
                            color="error" 
                            variant="contained" 
                            disabled={expulsarMutation.isPending || acoesDesabilitadas}
                        >
                            {expulsarMutation.isPending ? 'Removendo...' : 'Sim, remover aluno'}
                        </Button>
                    </DialogActions>
                </Dialog>

                {turmaId && (
                    <GerarRelatorioDialog
                        open={relatorioAberto}
                        onClose={() => setRelatorioAberto(false)}
                        turmaId={turmaId}
                    />
                )}

                <Snackbar
                    open={Boolean(aviso)}
                    autoHideDuration={5000}
                    onClose={() => setAviso(null)}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
                >
                    {aviso ? (
                        <Alert onClose={() => setAviso(null)} severity={aviso.severidade} variant="filled">
                            {aviso.mensagem}
                        </Alert>
                    ) : undefined}
                </Snackbar>
            </div>
        </div>
    );
}
