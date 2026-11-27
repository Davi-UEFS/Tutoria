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
import { useQueryClient } from '@tanstack/react-query';

// Hooks do TanStack Query
import { useBuscarAlunosDaTurma } from '../../../shared/hooks/query/useBuscarAlunosDaTurma';
import { useExpulsarAluno } from '../../../shared/hooks/delete/useExpulsarAluno';
import { useBuscarConfiguracaoAvaliacao } from '../../../shared/hooks/query/useBuscarConfiguracaoAvaliacao';
import { useBuscarTodasSessoesDaTurma } from '../../../shared/hooks/query/useBuscarTodasSessoesDaTurma';
import { useBuscarProblemasDaTurma } from '../../../shared/hooks/query/useBuscarProblemasDaTurma';
import { useBuscarChamada } from '../../../shared/hooks/query/useBuscarChamada';
import { useBuscarAvaliacaoAluno } from '../../../shared/hooks/query/useBuscarAvaliacaoAluno';

import { type Sessao } from '../../../shared/services/sessaoService';
import { type AlunoTurmaResponse } from '../../../shared/services/inscricaoService';
import { type ItemChamadaResponse, type ChamadaResponse } from '../../../shared/services/chamadaService';
import { type AvaliacaoAlunoResponse } from '../../../shared/services/avaliacaoService';

import HistoricoAluno from '../components/HistoricoAluno';
import './SalaGeralPage.css';
import '../components/HistoricoAluno.css';
import { TurmaNavegacao } from '../components/TurmaNavegacao';
import GerarRelatorioDialog from '../components/GerarRelatorioDialog';
import AlunoCard from '../../../shared/components/AlunoCard';
import PaginationComponent from '../../../shared/components/PaginationComponent';

interface DesempenhoSessaoAluno {
    sessao: Sessao;
    problemaNome: string;
    participacao: ItemChamadaResponse;
    avaliacao: AvaliacaoAlunoResponse | null;
}

// Subcomponente interno para buscar a chamada de uma sessão específica reativamente via hook
function SessaoChamadaLoader({
    sessaoId,
    onLoaded,
}: {
    sessaoId: string;
    onLoaded: (sessaoId: string, chamada: ChamadaResponse) => void;
}) {
    const { data: chamada } = useBuscarChamada(sessaoId, Boolean(sessaoId));

    useMemo(() => {
        if (chamada) {
            onLoaded(sessaoId, chamada);
        }
    }, [chamada, sessaoId, onLoaded]);

    return null;
}

// Subcomponente interno para carregar o histórico de avaliação do aluno selecionado via hook
function AvaliacaoAlunoLoader({
    sessaoId,
    alunoId,
    presente,
    onLoaded,
}: {
    sessaoId: string;
    alunoId: string;
    presente: boolean;
    onLoaded: (sessaoId: string, avaliacao: AvaliacaoAlunoResponse | null) => void;
}) {
    const { data: avaliacao } = useBuscarAvaliacaoAluno(sessaoId, alunoId, Boolean(sessaoId) && Boolean(alunoId) && presente);

    useMemo(() => {
        if (presente) {
            onLoaded(sessaoId, avaliacao ?? null);
        } else {
            onLoaded(sessaoId, null);
        }
    }, [avaliacao, sessaoId, presente, onLoaded]);

    return null;
}

export default function TurmaAlunosPage() {
    const { turmaId, alunoId } = useParams<{ turmaId: string; alunoId?: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [paginaAtual, setPaginaAtual] = useState(0);
    const [tamanhoPagina] = useState(10);

    const { data: alunosData, isLoading: carregandoAlunos, error: erroAlunos } = useBuscarAlunosDaTurma(turmaId || '', paginaAtual, tamanhoPagina, true);
    const { data: sessoes, isLoading: carregandoSessoes, error: erroSessoes } = useBuscarTodasSessoesDaTurma(turmaId || '');
    const { data: problemas, isLoading: carregandoProblemas, error: erroProblemas } = useBuscarProblemasDaTurma(turmaId || '');
    const { data: criterios, isLoading: carregandoCriterios, error: erroCriterios } = useBuscarConfiguracaoAvaliacao(turmaId || '');

    const expulsarMutation = useExpulsarAluno();

    const carregando = carregandoAlunos || carregandoSessoes || carregandoProblemas || carregandoCriterios;
    const erroObj = erroAlunos || erroSessoes || erroProblemas || erroCriterios;
    const erro = erroObj instanceof Error ? erroObj.message : erroObj ? 'Ocorreu um erro ao carregar os dados da turma.' : null;

    const totalPaginas = alunosData?.totalPages ?? 0;
    const totalAlunos = alunosData?.totalElements ?? 0;
    const alunos = alunosData?.content ?? [];

    const sessoesConcluidas = useMemo(() => {
        return sessoes?.filter((sessao) => sessao.status === 'CONCLUIDA') || [];
    }, [sessoes]);

    const problemasPorId = useMemo(() => {
        return Object.fromEntries(problemas?.map((problema) => [problema.id, problema]) || []);
    }, [problemas]);

    // Estados locais para controle de cache reativo das chamadas e avaliações carregadas pelos hooks
    const [chamadasPorSessao, setChamadasPorSessao] = useState<Record<string, ChamadaResponse>>({});
    const [avaliacoesPorSessao, setAvaliacoesPorSessao] = useState<Record<string, AvaliacaoAlunoResponse | null>>({});

    const [alunoParaRemover, setAlunoParaRemover] = useState<AlunoTurmaResponse | null>(null);
    const [relatorioAberto, setRelatorioAberto] = useState(false);

    const [aviso, setAviso] = useState<{
        mensagem: string;
        severidade: 'success' | 'info' | 'error';
    } | null>(null);

    const handleChamadaCarregada = useMemo(() => {
        return (sessaoId: string, chamada: ChamadaResponse) => {
            setChamadasPorSessao((prev) => ({ ...prev, [sessaoId]: chamada }));
        };
    }, []);

    const handleAvaliacaoCarregada = useMemo(() => {
        return (sessaoId: string, avaliacao: AvaliacaoAlunoResponse | null) => {
            setAvaliacoesPorSessao((prev) => ({ ...prev, [sessaoId]: avaliacao }));
        };
    }, []);

    // Cálculo reativo dos resumos dos alunos baseado nos dados de chamada do TanStack Query
    const resumosAlunos = useMemo(() => {
        return Object.fromEntries(
            alunos.map((aluno) => {
                const participacoes = Object.values(chamadasPorSessao)
                    .map((chamada) => chamada.participacoes.find((item) => item.alunoId === aluno.id && item.participacaoId))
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
                    aluno.id,
                    {
                        presencas: participacoes.filter((p) => p.presente).length,
                        sessoesConsideradas: participacoes.length,
                        papeis,
                    },
                ];
            })
        );
    }, [alunos, chamadasPorSessao]);

    const alunoSelecionado = alunoId
        ? alunos.find((aluno) => aluno.id === alunoId)
        : undefined;

    // Cálculo do desempenho detalhado do aluno selecionado utilizando os dados reativos
    const desempenhoAluno = useMemo((): DesempenhoSessaoAluno[] => {
        if (!alunoId) return [];

        return sessoesConcluidas
            .map((sessao) => {
                const chamada = chamadasPorSessao[sessao.id];
                const participacao = chamada?.participacoes.find((item) => item.alunoId === alunoId);
                if (!participacao?.participacaoId) return null;

                const problema = problemasPorId[sessao.problemaId];
                const avaliacao = avaliacoesPorSessao[sessao.id] ?? null;

                return {
                    sessao,
                    problemaNome: problema?.titulo ?? 'Problema',
                    participacao,
                    avaliacao,
                };
            })
            .filter((item): item is DesempenhoSessaoAluno => item !== null)
            .sort((a, b) => a.sessao.dataPlanejada.localeCompare(b.sessao.dataPlanejada));
    }, [alunoId, sessoesConcluidas, chamadasPorSessao, problemasPorId, avaliacoesPorSessao]);

    const taxaFrequencia = (aluno: AlunoTurmaResponse): number | null => {
        const resumo = resumosAlunos[aluno.id];
        return resumo && resumo.sessoesConsideradas > 0
            ? Math.round((resumo.presencas / resumo.sessoesConsideradas) * 100)
            : null;
    };

    const desempenhoPorProblema: [string, DesempenhoSessaoAluno[]][] = Object.values(
        desempenhoAluno.reduce<Record<string, DesempenhoSessaoAluno[]>>((grupos, desempenho) => {
            (grupos[desempenho.sessao.problemaId] ??= []).push(desempenho);
            return grupos;
        }, {})
    ).map((sessoes) => [sessoes[0].problemaNome, sessoes]);

    const notasFinais = desempenhoAluno
        .map((item) => item.avaliacao?.notaComPapel)
        .filter((nota): nota is number => nota != null);
    
    const mediaGeral = notasFinais.length > 0
        ? notasFinais.reduce((total, nota) => total + nota, 0) / notasFinais.length
        : null;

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
        if (!turmaId || !alunoParaRemover) return;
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

    const carregandoResumo = sessoesConcluidas.some((s) => !chamadasPorSessao[s.id]);

    return (
        <div className="sala">
            <div className="sala__conteudo">
                <TurmaNavegacao turmaId={turmaId} />

                {/* Renderiza os loaders reativos de chamadas para cada sessão concluída */}
                {sessoesConcluidas.map((sessao) => (
                    <SessaoChamadaLoader
                        key={sessao.id}
                        sessaoId={sessao.id}
                        onLoaded={handleChamadaCarregada}
                    />
                ))}

                {/* Se houver aluno selecionado, carrega as avaliações de suas participações de forma reativa */}
                {alunoId && desempenhoAluno.map((item) => (
                    <AvaliacaoAlunoLoader
                        key={`av-${item.sessao.id}`}
                        sessaoId={item.sessao.id}
                        alunoId={alunoId}
                        presente={item.participacao.presente}
                        onLoaded={handleAvaliacaoCarregada}
                    />
                ))}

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
                                        grupos={desempenhoPorProblema}
                                        criterios={criterios ?? []}
                                        carregando={carregandoResumo}
                                        erro={''}
                                        onEditar={(sessaoId) => navigate(`/turmas/${turmaId}/sessoes/${sessaoId}/avaliacao`)}
                                    />
                                ) : (
                                    <Alert severity="info">O aluno não está mais inscrito nesta turma.</Alert>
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
                                            bgcolor: '#E8F4FC',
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
                                        Matrícula em vermelho: Esse registro é de um aluno que já saiu da turma.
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
                                                    erroResumo={undefined}
                                                    contarPapeisDoAluno={contarPapeisDoAluno}
                                                    taxaFrequencia={taxaFrequencia}
                                                    abrirDetalhes={abrirDetalhes}
                                                    removerAluno={(alunoTurma) => setAlunoParaRemover(alunoTurma)}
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
                            disabled={expulsarMutation.isPending}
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
