import { useState, useMemo, useEffect } from 'react';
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

// Services remanescentes para chamadas pontuais de histórico / chamada
import { chamadaService, type ChamadaResponse, type ItemChamadaResponse } from '../../../shared/services/chamadaService';
import { avaliacaoService, type AvaliacaoAlunoResponse } from '../../../shared/services/avaliacaoService';
import { type Sessao } from '../../../shared/services/sessaoService';
import { type AlunoTurmaResponse } from '../../../shared/services/inscricaoService';

import HistoricoAluno from '../components/HistoricoAluno';
import './SalaGeralPage.css';
import '../components/HistoricoAluno.css';
import { TurmaNavegacao } from '../components/TurmaNavegacao';
import GerarRelatorioDialog from '../components/GerarRelatorioDialog';
import AlunoCard from '../../../shared/components/AlunoCard';
import PaginationComponent from '../../../shared/components/PaginationComponent';

interface ResumoAluno {
    presencas: number;
    sessoesConsideradas: number;
    papeis: Record<string, number>;
}

interface DesempenhoSessaoAluno {
    sessao: Sessao;
    problemaNome: string;
    participacao: ItemChamadaResponse;
    avaliacao: AvaliacaoAlunoResponse | null;
}

export default function TurmaAlunosPage() {
    const { turmaId, alunoId } = useParams<{ turmaId: string; alunoId?: string }>();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const [paginaAtual, setPaginaAtual] = useState(0);
    const [tamanhoPagina] = useState(10); // Ajustado para paginação padrão

    const { data: alunosData, isLoading: carregandoAlunos, error: erroAlunos } = useBuscarAlunosDaTurma(turmaId || '', paginaAtual, tamanhoPagina);
    const { data: sessoes, isLoading: carregandoSessoes, error: erroSessoes } = useBuscarTodasSessoesDaTurma(turmaId || '');
    const { data: problemas, isLoading: carregandoProblemas, error: erroProblemas } = useBuscarProblemasDaTurma(turmaId || '');
    const { data: criterios, isLoading: carregandoCriterios, error: erroCriterios } = useBuscarConfiguracaoAvaliacao(turmaId || '');

    // Mutação de expulsar aluno com invalidação automática de cache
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

    // Estados locais para relatórios, modais e resumos complementares
    const [chamadasPorSessao, setChamadasPorSessao] = useState<Record<string, ChamadaResponse>>({});
    const [resumosAlunos, setResumosAlunos] = useState<Record<string, ResumoAluno>>({});
    const [erroResumo, setErroResumo] = useState('');
    const [carregandoResumo, setCarregandoResumo] = useState(true);

    const [desempenhoAluno, setDesempenhoAluno] = useState<DesempenhoSessaoAluno[]>([]);
    const [carregandoDesempenho, setCarregandoDesempenho] = useState(false);
    const [erroDesempenho, setErroDesempenho] = useState('');

    const [alunoParaRemover, setAlunoParaRemover] = useState<AlunoTurmaResponse | null>(null);
    const [relatorioAberto, setRelatorioAberto] = useState(false);

    const [aviso, setAviso] = useState<{
        mensagem: string;
        severidade: 'success' | 'info' | 'error';
    } | null>(null);

    // 2. Carregamento otimizado de chamadas e frequências das sessões concluídas
    useEffect(() => {
        if (!turmaId || sessoesConcluidas.length === 0 || alunos.length === 0) {
            setCarregandoResumo(false);
            return;
        }

        let ativo = true;
        setCarregandoResumo(true);
        setErroResumo('');

        async function carregarFrequencias() {
            try {
                const chamadas: Array<{ sessaoId: string; chamada: ChamadaResponse }> = [];
                for (let inicio = 0; inicio < sessoesConcluidas.length; inicio += 8) {
                    const lote = sessoesConcluidas.slice(inicio, inicio + 8);
                    const resultados = await Promise.all(
                        lote.map(async (sessao) => ({
                            sessaoId: sessao.id,
                            chamada: await chamadaService.obterChamada(sessao.id),
                        }))
                    );
                    chamadas.push(...resultados);
                    if (!ativo) return;
                }

                const chamadasMap = Object.fromEntries(
                    chamadas.map(({ sessaoId, chamada }) => [sessaoId, chamada])
                );

                const resumos = Object.fromEntries(
                    alunos.map((aluno) => {
                        const participacoes = chamadas
                            .map(({ chamada }) =>
                                chamada.participacoes.find((item) => item.alunoId === aluno.id)
                            )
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

                if (!ativo) return;
                setChamadasPorSessao(chamadasMap);
                setResumosAlunos(resumos);
            } catch (error) {
                if (!ativo) return;
                setErroResumo(
                    error instanceof Error
                        ? error.message
                        : 'Não foi possível carregar os dados de frequência e papéis.'
                );
            } finally {
                if (ativo) setCarregandoResumo(false);
            }
        }

        void carregarFrequencias();

        return () => {
            ativo = false;
        };
    }, [turmaId, sessoesConcluidas, alunos]);

    const alunoSelecionado = alunoId
        ? alunos.find((aluno) => aluno.id === alunoId)
        : undefined;

    // 3. Carregamento do histórico detalhado de um aluno específico
    useEffect(() => {
        if (!alunoId || !turmaId || !alunoSelecionado || sessoesConcluidas.length === 0) return;

        let ativo = true;
        setCarregandoDesempenho(true);
        setErroDesempenho('');
        setDesempenhoAluno([]);

        async function carregarHistoricoAluno() {
            try {
                const desempenhoPromises = sessoesConcluidas.map(async (sessao) => {
                    const participacao = chamadasPorSessao[sessao.id]?.participacoes
                        .find((item) => item.alunoId === alunoId);
                    if (!participacao) return null;

                    const problema = problemasPorId[sessao.problemaId];
                    const avaliacao = participacao.presente
                        ? await avaliacaoService.obterAvaliacao(sessao.id, alunoId!)
                        : null;

                    return {
                        sessao,
                        problemaNome: problema?.titulo ?? 'Problema',
                        participacao,
                        avaliacao,
                    };
                });

                const resultadoDesempenho = await Promise.all(desempenhoPromises);
                if (!ativo) return;

                setDesempenhoAluno(
                    resultadoDesempenho
                        .filter((item): item is DesempenhoSessaoAluno => item !== null)
                        .sort((a, b) => a.sessao.dataPlanejada.localeCompare(b.sessao.dataPlanejada))
                );
            } catch (error) {
                if (!ativo) return;
                setErroDesempenho(
                    error instanceof Error ? error.message : 'Não foi possível carregar as notas do aluno.'
                );
            } finally {
                if (ativo) setCarregandoDesempenho(false);
            }
        }

        void carregarHistoricoAluno();

        return () => {
            ativo = false;
        };
    }, [alunoId, alunoSelecionado, chamadasPorSessao, problemasPorId, sessoesConcluidas, turmaId]);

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
            // Invalida o cache de alunos para atualizar a listagem via TanStack Query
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
                                        grupos={desempenhoPorProblema}
                                        criterios={criterios ?? []}
                                        carregando={carregandoResumo || carregandoDesempenho}
                                        erro={erroResumo || erroDesempenho}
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