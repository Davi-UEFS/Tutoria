import { useEffect, useState, useCallback } from 'react';
import {
    Box,
    Stack,
    Button,
    Typography,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Alert,
    CircularProgress,
    List,
    ListItemButton,
    ListItemText,
    Chip,
    Paper
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';

import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { ProblemaDropdown } from '../components/ProblemaDropdown';
import { SessaoHeader } from '../components/SessaoHeader';
import { SessaoAlunoCard, type Aluno } from '../components/SessaoAlunoCard';

import {
    criarSessao,
    atualizarSessao,
    listarSessoesPorTurma,
    type Sessao
} from '../../../shared/services/sessaoService';
import {
    buscarProblemasPorTurma,
    type Problema
} from '../../../shared/services/problemasService';
import { turmaService } from '../../../shared/services/turmaService';
import { inscricaoService } from '../../../shared/services/inscricaoService';

import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas
import { TurmaNavegacao } from '../../turmas/components/TurmaNavegacao';
import { obterNumeroSessaoNaTurma } from '../../../shared/utils/numeroSessao';

const obterDataAtual = () => {
    const agora = new Date();

    return [
        agora.getFullYear(),
        String(agora.getMonth() + 1).padStart(2, '0'),
        String(agora.getDate()).padStart(2, '0')
    ].join('-');
};

const listarTodasSessoesTurma = async (turmaId: string): Promise<Sessao[]> => {
    const primeiraPagina = await listarSessoesPorTurma(turmaId, 0, 100);

    const sessoes = [...primeiraPagina.content];

    for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina++) {
        const resultado = await listarSessoesPorTurma(turmaId, pagina, 100);
        sessoes.push(...resultado.content);
    }

    return sessoes;
};

const statusConcluida = (status: string) =>
    status === 'CONCLUIDA' || status === 'FINALIZADA';

export default function VerSessaoPage() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const navigate = useNavigate();
    const [autoavaliacaoTurma, setAutoAvaliacaoTurma] = useState<boolean>(false);
    const [avaliacaoParesTurma, setAvaliacaoParesTurma] = useState<boolean>(false);
    const [sessao, setSessao] = useState<Sessao | null>(null);
    const [turmaAtiva, setTurmaAtiva] = useState<boolean | null>(null);
    const [numeroSessao, setNumeroSessao] = useState(0);
    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [alunos, setAlunos] = useState<Aluno[]>([]);
    const [problemaId, setProblemaId] = useState('');
    const [sessaoCriacao, setSessaoCriacao] = useState(false);
    const [fazAutoavaliacao, setFazAutoavaliacao] = useState(false);
    const [fazAvaliacaoPar, setFazAvaliacaoPar] = useState(false);
    const [carregando, setCarregando] = useState(true);
    const [criando, setCriando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);
    const [planejada, setPlanejada] = useState<Sessao | null>(null);
    const [historicoAberto, setHistoricoAberto] = useState(false);
    const [sessoesAnteriores, setSessoesAnteriores] = useState<Sessao[]>([]);
    const [carregandoHistorico, setCarregandoHistorico] = useState(false);
    const [reabrindoId, setReabrindoId] = useState<string | null>(null);
    const acoesDesabilitadas = turmaAtiva !== true;

    const carregarDados = useCallback(async () => {
        if (!turmaId || turmaId === "undefined") {
            setErro('Não foi possível identificar a turma.');
            setCarregando(false);
            return;
        }

        try {
            setCarregando(true);
            setErro(null);
            setTurmaAtiva(null);

            const [sessoesTurma, listaAlunos, turmaData, listaProblemas] =
                await Promise.all([
                    listarTodasSessoesTurma(turmaId),
                    inscricaoService.listarTodosAlunosDaTurma(turmaId),
                    turmaService.buscarPorId(turmaId),
                    buscarProblemasPorTurma(turmaId)
                ]);

            setProblemas(listaProblemas);

            setAlunos(listaAlunos.map(a => ({
                id: a.id,
                nome: a.nome,
                fotoUrl: a.fotoPerfilUrl || ''
            })));

            setAutoAvaliacaoTurma(turmaData.autoavaliacao);
            setAvaliacaoParesTurma(turmaData.avaliacaoPares);
            setTurmaAtiva(turmaData.ativa);

            // Identifica uma sessão em andamento na turma.
            const atual = sessoesTurma.find(
                s => s.status === 'EM_ANDAMENTO'
            );

            if (atual) {
                setSessao(atual);

                setNumeroSessao(obterNumeroSessaoNaTurma(sessoesTurma, atual.id) ?? 0);

                setPlanejada(null);
            } else {
                setSessao(null);
                setNumeroSessao(0);

                const dataAtual = obterDataAtual();

                const sessaoParaHoje = sessoesTurma.find(s =>
                    s.dataPlanejada.slice(0, 10) === dataAtual &&
                    s.status === 'PLANEJADA'
                );

                setPlanejada(sessaoParaHoje ?? null);
            }
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : 'Não foi possível carregar a sessão atual.'
            );
        } finally {
            setCarregando(false);
        }
    }, [turmaId]);

    const abrirHistorico = async () => {
        if (!turmaId || acoesDesabilitadas) return;

        setHistoricoAberto(true);
        setCarregandoHistorico(true);
        setErro(null);

        try {
            const sessoesTurma = await listarTodasSessoesTurma(turmaId);

            // Impede a abertura de outra sessão se já houver uma em andamento.
            const existeSessaoEmAndamento = sessoesTurma.some(
                s => s.status === 'EM_ANDAMENTO'
            );

            if (existeSessaoEmAndamento) {
                setHistoricoAberto(false);
                await carregarDados();
                setErro('Já existe uma sessão em andamento nesta turma.');
                return;
            }

            const dataAtual = obterDataAtual();

            const anteriores = sessoesTurma
                .filter(s => {
                    const dataPlanejada = s.dataPlanejada.slice(0, 10);

                    return (
                        dataPlanejada < dataAtual &&
                        (
                            s.status === 'PLANEJADA' ||
                            statusConcluida(s.status)
                        )
                    );
                })
                .sort((a, b) =>
                    b.dataPlanejada.localeCompare(a.dataPlanejada)
                );

            setSessoesAnteriores(anteriores);
        } catch (error) {
            setHistoricoAberto(false);

            setErro(
                error instanceof Error
                    ? error.message
                    : 'Não foi possível carregar o histórico de sessões.'
            );
        } finally {
            setCarregandoHistorico(false);
        }
    };

    const handleReabrirSessao = async (sessaoSelecionada: Sessao) => {
        if (!turmaId || reabrindoId || acoesDesabilitadas) return;

        try {
            setReabrindoId(sessaoSelecionada.id);
            setErro(null);

            // Consulta novamente para evitar abrir uma sessão
            // enquanto outra já estiver em andamento.
            const sessoesTurma = await listarTodasSessoesTurma(turmaId);

            const existeSessaoEmAndamento = sessoesTurma.some(
                s => s.status === 'EM_ANDAMENTO'
            );

            if (existeSessaoEmAndamento) {
                setHistoricoAberto(false);
                await carregarDados();
                setErro('Já existe uma sessão em andamento nesta turma.');
                return;
            }

            // Recupera a versão mais atualizada da sessão selecionada.
            const sessaoOriginal = sessoesTurma.find(
                s => s.id === sessaoSelecionada.id
            );

            if (!sessaoOriginal) {
                throw new Error('A sessão selecionada não foi encontrada.');
            }

            const dataAtual = obterDataAtual();
            const dataPlanejada = sessaoOriginal.dataPlanejada.slice(0, 10);

            if (
                dataPlanejada >= dataAtual ||
                !(
                    sessaoOriginal.status === 'PLANEJADA' ||
                    statusConcluida(sessaoOriginal.status)
                )
            ) {
                throw new Error(
                    'Esta sessão não está mais disponível para reabertura.'
                );
            }

            // Atualiza a sessão original, sem criar uma nova.
            await atualizarSessao({
                sessao: sessaoOriginal.id,
                problema: sessaoOriginal.problemaId,
                dataPlanejada: dataPlanejada,
                status: 'EM_ANDAMENTO',
                autoavaliacao: sessaoOriginal.autoavaliacao,
                avaliacaoPares: sessaoOriginal.avaliacaoPares
            });

            setHistoricoAberto(false);
            setSessoesAnteriores([]);

            // Atualiza os dados da página utilizando a sessão reaberta.
            await carregarDados();

        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : 'Não foi possível reabrir a sessão.'
            );
        } finally {
            setReabrindoId(null);
        }
    };

    useEffect(() => {
        carregarDados();
    }, [carregarDados]);

    const handleCloseDialog = () => {
        if (criando) return;
        setSessaoCriacao(false);
        setProblemaId('');
        setFazAutoavaliacao(false);
        setFazAvaliacaoPar(false);
        setErro(null);
    };

    const onClickCriar = async () => {
        if (!turmaId || acoesDesabilitadas) return;

        setErro(null);

        try {
            const dataAtual = obterDataAtual();
            const sessoesTurma = await listarTodasSessoesTurma(turmaId);

            // Não permite iniciar outra sessão na turma.
            if (sessoesTurma.some(s => s.status === 'EM_ANDAMENTO')) {
                await carregarDados();
                setErro('Já existe uma sessão em andamento nesta turma.');
                return;
            }

            // Mantém a regra atual: não criar outra sessão
            // quando já existe uma concluída hoje.
            const sessaoConcluidaHoje = sessoesTurma.find(s =>
                s.dataPlanejada.slice(0, 10) === dataAtual &&
                statusConcluida(s.status)
            );

            if (sessaoConcluidaHoje) {
                setErro(
                    'Já existe uma sessão concluída hoje. Não é possível criar uma nova sessão no mesmo dia.'
                );
                return;
            }

            const sessaoExistente = sessoesTurma.find(s =>
                s.dataPlanejada.slice(0, 10) === dataAtual &&
                s.status === 'PLANEJADA'
            );

            if (sessaoExistente) {
                await atualizarSessao({
                    sessao: sessaoExistente.id,
                    problema: sessaoExistente.problemaId,
                    dataPlanejada: sessaoExistente.dataPlanejada.slice(0, 10),
                    status: 'EM_ANDAMENTO',
                    autoavaliacao: sessaoExistente.autoavaliacao,
                    avaliacaoPares: sessaoExistente.avaliacaoPares
                });

                await carregarDados();
            } else {
                setFazAutoavaliacao(autoavaliacaoTurma);
                setFazAvaliacaoPar(avaliacaoParesTurma);
                setSessaoCriacao(true);
            }
        } catch (error) {
            const mensagemErro = error instanceof Error ? error.message : '';

            setErro(mensagemErro || 'Ocorreu um erro ao iniciar a sessão.');
        }
    };

    const handleCriarSessao = async () => {
        if (acoesDesabilitadas) return;
        if (!problemaId) {
            setErro('Por favor, selecione um problema.');
            return;
        }

        try {
            setErro(null);
            setCriando(true);

            const dataAtual = obterDataAtual();

            const problemaSelecionado = problemas.find(
                p => p.id === problemaId
            );

            if (problemaSelecionado) {
                if (
                    dataAtual < problemaSelecionado.dataInicio ||
                    dataAtual > problemaSelecionado.dataFim
                ) {
                    setErro(
                        `Não é possível abrir uma sessão fora do período do problema selecionado (entre ${problemaSelecionado.dataInicio.split('-').reverse().join('/')} e ${problemaSelecionado.dataFim.split('-').reverse().join('/')}).`
                    );
                    return;
                }
            }

            await criarSessao({
                problema: problemaId,
                dataPlanejada: dataAtual,
                status: 'EM_ANDAMENTO',
                autoavaliacao: fazAutoavaliacao,
                avaliacaoPares: fazAvaliacaoPar
            });

            setSessaoCriacao(false);
            setProblemaId('');

            await carregarDados();

        } catch (error) {
            const mensagemErro = error instanceof Error ? error.message : '';

            setErro(mensagemErro || 'Ocorreu um erro ao iniciar a sessão.');
        } finally {
            setCriando(false);
        }
    };

    const formatarData = (data: string) => {
        const [ano, mes, dia] = data.split('-').map(Number);
        return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
    };

    return (
        <div className="sala">
            <div className="sala__conteudo">

                <TurmaNavegacao turmaId={turmaId} />
                {turmaAtiva === false && (
                    <Alert severity="info" sx={{ mt: 2 }}>Turma inativa: abertura e reabertura de sessões estão desabilitadas.</Alert>
                )}

                <Stack sx={{ maxWidth: '450px', alignItems: 'center', justifyContent: "center", margin: "0 auto" }}>

                    {erro && !sessaoCriacao && (
                        <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{erro}</Alert>
                    )}

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "var(--tutoria-texto-secundario, #7c8a9c)", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "var(--tutoria-texto-secundario, #7c8a9c)" }} />
                        </Box>
                    ) : sessao ? (
                        <Box sx={{ width: '100%', alignItems: "center", justifyContent: "center" }}>
                            <SessaoHeader
                                titulo={`Sessão ${numeroSessao}`}
                                data={formatarData(sessao.dataPlanejada)}
                                hora="Em andamento"
                                desabilitado={acoesDesabilitadas}
                                onIniciarAvaliacao={() =>
                                    navigate(`/turmas/${turmaId}/sessoes/${sessao.id}/avaliacao`)
                                }
                            />

                            <Stack spacing={2} sx={{ width: "100%", alignItems: "center" }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: '14px', mb: 2 }}>
                                    Alunos da Turma
                                </Typography>

                                {alunos.length > 0 ? (
                                    <Box sx={{
                                        display: 'grid',
                                        gridTemplateColumns: { xs: '1fr', md: 'auto auto' },
                                        justifyContent: 'center',
                                        justifyItems: 'center',
                                        gap: 3,
                                        width: '100%'
                                    }}>
                                        {alunos.map(aluno => (
                                            <SessaoAlunoCard key={aluno.id} aluno={aluno} />
                                        ))}
                                    </Box>
                                ) : (
                                    <Paper
                                        variant="outlined"
                                        sx={{ width: '100%', maxWidth: 480, p: 3, borderRadius: 3, textAlign: 'center' }}
                                    >
                                        <Typography sx={{ fontWeight: 700 }}>
                                            Nenhum aluno inscrito nesta turma
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 2 }}>
                                            Compartilhe o convite da turma para incluir alunos.
                                        </Typography>
                                        <Button
                                            variant="outlined"
                                            disabled={!turmaId}
                                            onClick={() => navigate(`/turmas/${turmaId}`)}
                                        >
                                            Ver convite da turma
                                        </Button>
                                    </Paper>
                                )}
                            </Stack>
                        </Box>
                    ) : (
                        <Stack sx={{ width: '100%', alignItems: 'center', mt: 2 }}>
                            <Typography
                                sx={{
                                    margin: "48px 0 24px",
                                    textAlign: "center",
                                    color: "var(--tutoria-texto-secundario, #7c8a9c)",
                                    fontFamily: "'Poppins', sans-serif"
                                }}
                            >
                                {planejada
                                    ? 'Há uma sessão planejada para hoje!'
                                    : 'Não há nenhuma sessão planejada.'}
                            </Typography>

                            <Stack
                                spacing={2}
                                sx={{ width: '100%', alignItems: 'center' }}
                            >
                                <Button
                                    fullWidth
                                    variant="contained"
                                    startIcon={<Add />}
                                    onClick={() => {
                                        setErro(null);
                                        onClickCriar();
                                    }}
                                    disabled={acoesDesabilitadas}
                                    sx={{
                                        maxWidth: '360px',
                                        fontFamily: "'Poppins', sans-serif",
                                        fontWeight: 500
                                    }}
                                >
                                    {planejada
                                        ? 'Abrir sessão planejada'
                                        : 'Criar Sessão Agora'}
                                </Button>

                                <Button
                                    fullWidth
                                    variant="outlined"
                                    onClick={abrirHistorico}
                                    disabled={acoesDesabilitadas}
                                    sx={{
                                        maxWidth: '360px',
                                        fontFamily: "'Poppins', sans-serif",
                                        fontWeight: 500,
                                        borderRadius: 1,
                                        borderColor: 'var(--tutoria-link, #056AB5)',
                                        color: 'var(--tutoria-link, #056AB5)',
                                        '&:hover': {
                                            borderColor: '#034F88',
                                            backgroundColor: 'var(--tutoria-fundo-info, #F2F7FC)'
                                        }
                                    }}
                                >
                                    Abrir sessão anterior
                                </Button>
                            </Stack>
                        </Stack>
                    )}
                </Stack>

                <Dialog open={sessaoCriacao} onClose={handleCloseDialog} fullWidth maxWidth="xs">
                    <DialogTitle sx={{ fontWeight: 'bold' }}>Abrir nova sessão</DialogTitle>
                    <DialogContent>
                        {erro && <Alert severity="error" sx={{ mb: 2 }}>{erro}</Alert>}

                        <Stack sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary' }}>
                                Problema:
                            </Typography>
                            <ProblemaDropdown problemas={problemas} value={problemaId} onChange={setProblemaId} />
                        </Stack>

                        <Stack sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary' }}>
                                Habilitar Autoavaliação:
                            </Typography>
                            <SwitchComponent checked={fazAutoavaliacao} onChange={e => setFazAutoavaliacao(e.target.checked)} />
                        </Stack>

                        <Stack sx={{ mb: 1 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary' }}>
                                Habilitar Avaliação em Pares:
                            </Typography>
                            <SwitchComponent checked={fazAvaliacaoPar} onChange={e => setFazAvaliacaoPar(e.target.checked)} />
                        </Stack>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleCloseDialog} disabled={criando}>Cancelar</Button>
                        <Button onClick={handleCriarSessao} variant="contained" disabled={criando || acoesDesabilitadas}>
                            {criando ? 'Salvando...' : 'Abrir sessão'}
                        </Button>
                    </DialogActions>
                </Dialog>

                <Dialog
                    open={historicoAberto}
                    onClose={() => !reabrindoId && setHistoricoAberto(false)}
                    fullWidth
                    maxWidth="sm"
                >
                    <DialogTitle sx={{ fontWeight: 'bold' }}>
                        Abrir sessão anterior
                    </DialogTitle>

                    <DialogContent dividers>
                        {carregandoHistorico ? (
                            <Stack
                                alignItems="center"
                                justifyContent="center"
                                spacing={2}
                                sx={{ py: 4 }}
                            >
                                <CircularProgress size={28} />
                                <Typography
                                    sx={{
                                        fontFamily: "'Poppins', sans-serif",
                                        fontSize: 14,
                                        color: 'text.secondary'
                                    }}
                                >
                                    Carregando sessões anteriores...
                                </Typography>
                            </Stack>
                        ) : sessoesAnteriores.length === 0 ? (
                            <Typography
                                sx={{
                                    py: 3,
                                    textAlign: 'center',
                                    color: 'var(--tutoria-texto-secundario, #7c8a9c)',
                                    fontFamily: "'Poppins', sans-serif",
                                    fontSize: 14
                                }}
                            >
                                Não existem sessões anteriores disponíveis para abertura.
                            </Typography>
                        ) : (
                            <List disablePadding>
                                {sessoesAnteriores.map(sessaoAnterior => {
                                    const nomeProblema = problemas.find(
                                        p => p.id === sessaoAnterior.problemaId
                                    )?.titulo ?? 'Problema';

                                    const concluida = statusConcluida(
                                        sessaoAnterior.status
                                    );

                                    const estaReabrindo =
                                        reabrindoId === sessaoAnterior.id;

                                    return (
                                        <ListItemButton
                                            key={sessaoAnterior.id}
                                            onClick={() => handleReabrirSessao(sessaoAnterior)}
                                            disabled={Boolean(reabrindoId) || acoesDesabilitadas}
                                            sx={{
                                                borderRadius: 2,
                                                mb: 1,
                                                border: '1px solid var(--tutoria-borda, #E0E5EA)',
                                                alignItems: 'center',
                                                '&:hover': {
                                                    backgroundColor: 'var(--tutoria-fundo-info, #F2F7FC)'
                                                }
                                            }}
                                        >
                                            <ListItemText
                                                primary={
                                                    <Typography
                                                        sx={{
                                                            fontFamily: "'Poppins', sans-serif",
                                                            fontWeight: 600,
                                                            fontSize: 14,
                                                            color: 'var(--tutoria-texto, #0B1C30)'
                                                        }}
                                                    >
                                                        {formatarData(
                                                            sessaoAnterior.dataPlanejada.slice(0, 10)
                                                        )}
                                                    </Typography>
                                                }
                                                secondary={
                                                    <Typography
                                                        sx={{
                                                            fontFamily: "'Poppins', sans-serif",
                                                            fontSize: 12,
                                                            color: 'var(--tutoria-texto-secundario, #596773)'
                                                        }}
                                                    >
                                                        {nomeProblema}
                                                    </Typography>
                                                }
                                            />

                                            {estaReabrindo ? (
                                                <CircularProgress size={22} />
                                            ) : (
                                                <Chip
                                                    size="small"
                                                    label={concluida ? 'Concluída' : 'Planejada'}
                                                    sx={{
                                                        fontFamily: "'Poppins', sans-serif",
                                                        fontWeight: 600,
                                                        fontSize: 11,
                                                        backgroundColor: concluida
                                                            ? 'var(--tutoria-fundo-info, #DCE9FF)'
                                                            : 'var(--tutoria-fundo-aviso, #FFDBCA)',
                                                        color: concluida
                                                            ? 'var(--tutoria-link, #006194)'
                                                            : 'var(--tutoria-texto-aviso, #341100)'
                                                    }}
                                                />
                                            )}
                                        </ListItemButton>
                                    );
                                })}
                            </List>
                        )}
                    </DialogContent>

                    <DialogActions>
                        <Button
                            onClick={() => setHistoricoAberto(false)}
                            disabled={Boolean(reabrindoId)}
                        >
                            Fechar
                        </Button>
                    </DialogActions>
                </Dialog>
            </div>
        </div>
    );
}
