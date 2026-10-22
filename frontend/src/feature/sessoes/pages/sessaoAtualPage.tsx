import { useEffect, useState, useCallback } from 'react';
import {
    Box, Stack, Button, Typography,
    Dialog, DialogTitle, DialogContent, Alert, CircularProgress
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { useParams, NavLink, useNavigate } from 'react-router-dom';

import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { ProblemaDropdown } from '../components/ProblemaDropdown';
import { SessaoHeader } from '../components/SessaoHeader';
import { SessaoAlunoCard, type Aluno } from '../components/SessaoAlunoCard';

import {
    criarSessao,
    listarSessoesPorProblema,
    atualizarSessao,
    listarSessoesPorTurma,
    type Sessao
} from '../services/sessaoService';
import {
    buscarProblemasPorTurma,
    type Problema
} from '../services/problemaService';
import { turmaService } from '../services/turmaService';

import '../../turmas/pages/SalaGeralPage.css'; // Estilo das abas

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Sessão Atual', caminho: '/sessao-atual' },
    { rotulo: 'Turma', caminho: '/turma' },
];

export default function VerSessaoPage() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const navigate = useNavigate();
    const base = `/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
    const [autoavaliacaoTurma, setAutoAvaliacaoTurma] = useState<boolean>(false);
    const [avaliacaoParesTurma, setAvaliacaoParesTurma] = useState<boolean>(false);
    const [sessao, setSessao] = useState<Sessao | null>(null);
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

    const carregarDados = useCallback(async () => {
        if (!turmaId || turmaId === "undefined") {
            setErro('Não foi possível identificar a turma.');
            setCarregando(false);
            return;
        }

        try {
            setCarregando(true);
            setErro(null);

            const listaProblemas = await buscarProblemasPorTurma(turmaId);
            setProblemas(listaProblemas);

            const [resultados, listaAlunos, turmaData, sessoesTurma] = await Promise.all([
                Promise.all(
                    listaProblemas.map(async (problema) => {
                        const pagina = await listarSessoesPorProblema(problema.id);
                        return { problema, sessoes: pagina.content };
                    })
                ),
                turmaService.listarAlunosDaTurma(turmaId),
                turmaService.buscarPorId(turmaId),
                listarSessoesPorTurma(turmaId)
            ]);

            const alunosFormatados = listaAlunos.map(a => ({
                id: a.id,
                nome: a.nome,
                fotoUrl: a.fotoPerfilUrl || ''
            }));

            setAlunos(alunosFormatados);
            setNomeTurma(turmaData.nome);
            setAutoAvaliacaoTurma(turmaData.autoavaliacao);
            setAvaliacaoParesTurma(turmaData.avaliacaoPares);

            const atual = resultados
                .flatMap(({ problema, sessoes }) =>
                    sessoes
                        .filter(s => s.status === 'EM_ANDAMENTO')
                        .map(s => ({ sessao: s, problema }))
                )[0];

            if (atual) {
                setSessao(atual.sessao);
                const sessoesDoProblema = resultados.find(r => r.problema.id === atual.sessao.problemaId)?.sessoes ?? [];
                const ordenadas = [...sessoesDoProblema].sort(
                    (a, b) => new Date(a.dataPlanejada).getTime() - new Date(b.dataPlanejada).getTime()
                );
                setNumeroSessao(ordenadas.findIndex(s => s.id === atual.sessao.id) + 1);
            } else {
                setSessao(null);
                setNumeroSessao(0);

                const agora = new Date();
                const dataAtual = [
                    agora.getFullYear(),
                    String(agora.getMonth() + 1).padStart(2, '0'),
                    String(agora.getDate()).padStart(2, '0')
                ].join('-');

                const sessaoParaHoje = sessoesTurma.content.find(s =>
                    s.dataPlanejada === dataAtual && s.status === 'PLANEJADA'
                );

                if (sessaoParaHoje) {
                    setPlanejada(sessaoParaHoje);
                } else {
                    setPlanejada(null);
                }
            }
        } catch (error) {
            setErro(error instanceof Error ? error.message : 'Não foi possível carregar a sessão atual.');
        } finally {
            setCarregando(false);
        }
    }, [turmaId]);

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
        if (turmaId) {
            setErro(null);
            try {
                const agora = new Date();
                const dataAtual = [
                    agora.getFullYear(),
                    String(agora.getMonth() + 1).padStart(2, '0'),
                    String(agora.getDate()).padStart(2, '0')
                ].join('-');

                const pagina = await listarSessoesPorTurma(turmaId);
                const sessoesTurma = pagina.content;

                // Validação preventiva: verifica se já existe uma sessão CONCLUÍDA (ou finalizada) hoje
                const sessaoConcluidaHoje = sessoesTurma.find(s =>
                    s.dataPlanejada === dataAtual && (s.status === 'CONCLUIDA' || s.status === 'FINALIZADA')
                );

                if (sessaoConcluidaHoje) {
                    setErro('Já existe uma sessão concluída hoje. Não é possível criar uma nova sessão no mesmo dia.');
                    return;
                }

                const sessaoExistente = sessoesTurma.find(s =>
                    s.dataPlanejada === dataAtual && s.status === 'PLANEJADA'
                );

                if (sessaoExistente) {
                    const probId = sessaoExistente.problemaId;
                    setProblemaId(probId);
                    const novaSessao = await atualizarSessao({
                        sessao: sessaoExistente.id,
                        problema: probId,
                        dataPlanejada: dataAtual,
                        status: 'EM_ANDAMENTO',
                        autoavaliacao: sessaoExistente.autoavaliacao,
                        avaliacaoPares: sessaoExistente.avaliacaoPares
                    });

                    setSessao(novaSessao);
                    await carregarDados();
                } else {
                    setFazAutoavaliacao(autoavaliacaoTurma);
                    setFazAvaliacaoPar(avaliacaoParesTurma);
                    setSessaoCriacao(true);
                }
            } catch (error) {
                // Se o erro vier do back-end, tratamos e exibimos uma mensagem mais clara caso seja referente à duplicidade/regra de negócio
                const mensagemErro = error instanceof Error ? error.message : '';
                setErro(mensagemErro || 'Ocorreu um erro ao iniciar a sessão.');
            }
        }
    }

    const handleCriarSessao = async () => {
        if (!problemaId) {
            setErro('Por favor, selecione um problema.');
            return;
        }

        try {
            setErro(null);
            setCriando(true);

            const agora = new Date();
            const dataAtual = [
                agora.getFullYear(),
                String(agora.getMonth() + 1).padStart(2, '0'),
                String(agora.getDate()).padStart(2, '0')
            ].join('-');

            const problemaSelecionado = problemas.find(p => p.id === problemaId);
            if (problemaSelecionado) {
                if (dataAtual < problemaSelecionado.dataInicio || dataAtual > problemaSelecionado.dataFim) {
                    setErro(`Não é possível abrir uma sessão fora do período do problema selecionado (entre ${problemaSelecionado.dataInicio.split('-').reverse().join('/')} e ${problemaSelecionado.dataFim.split('-').reverse().join('/')}).`);
                    return;
                }
            }

            const novaSessao = await criarSessao({
                problema: problemaId,
                dataPlanejada: dataAtual,
                status: 'EM_ANDAMENTO',
                autoavaliacao: fazAutoavaliacao,
                avaliacaoPares: fazAvaliacaoPar
            });

            setSessao(novaSessao);

            const paginaAtualizada = await listarSessoesPorProblema(problemaId);
            const ordenadas = [...paginaAtualizada.content].sort(
                (a, b) => new Date(a.dataPlanejada).getTime() - new Date(b.dataPlanejada).getTime()
            );

            setNumeroSessao(ordenadas.findIndex(s => s.id === novaSessao.id) + 1);
            setSessaoCriacao(false);
            setProblemaId('');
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

                <div className="titulo-linha">
                    <h1 className="titulo-linha__nome">{nomeTurma || "Carregando..."}</h1>
                    <nav className="abas" aria-label="Seções da turma">
                        {ABAS.map((aba) => (
                            <NavLink
                                key={aba.rotulo}
                                to={`${base}${aba.caminho}`}
                                end
                                className={aba.caminho === '/sessao-atual' ? 'aba aba--ativa' : 'aba'}
                            >
                                {aba.rotulo}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <Stack sx={{ maxWidth: '450px', alignItems: 'center', justifyContent: "center", margin: "0 auto" }}>

                    {erro && !sessaoCriacao && (
                        <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{erro}</Alert>
                    )}

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : sessao ? (
                        <Box sx={{ width: '100%', alignItems: "center", justifyContent: "center" }}>
                            <SessaoHeader
                                titulo={`Sessão ${numeroSessao}`}
                                data={formatarData(sessao.dataPlanejada)}
                                hora="Em andamento"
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
                                    <Typography sx={{ color: 'text.secondary', fontSize: '14px', textAlign: 'center' }}>
                                        Nenhum aluno encontrado para esta turma.
                                    </Typography>
                                )}
                            </Stack>
                        </Box>
                    ) : (
                        <Stack sx={{ width: '100%', alignItems: 'center', mt: 2 }}>
                            <Typography sx={{ margin: "48px 0 24px", textAlign: "center", color: "#7c8a9c", fontFamily: "'Poppins', sans-serif" }}>
                                {planejada ? 'Há uma sessão planejada para hoje!' : 'Não há nenhuma sessão planejada.'}
                            </Typography>

                            <Button
                                fullWidth
                                variant="contained"
                                startIcon={<Add />}
                                onClick={() => { setErro(null); onClickCriar(); }}
                                sx={{ maxWidth: '360px', fontFamily: "'Poppins', sans-serif", fontWeight: 500 }}
                            >
                                {planejada ? 'Abrir sessão planejada' : 'Criar nova sessão'}
                            </Button>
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

                        <Stack sx={{ mb: 2 }}>
                            <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: 'text.secondary' }}>
                                Habilitar Avaliação em Pares:
                            </Typography>
                            <SwitchComponent checked={fazAvaliacaoPar} onChange={e => setFazAvaliacaoPar(e.target.checked)} />
                        </Stack>

                        <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 2, gap: 1 }}>
                            <Button onClick={handleCloseDialog} disabled={criando}>Cancelar</Button>
                            <Button onClick={handleCriarSessao} variant="contained" disabled={criando}>
                                {criando ? 'Salvando...' : 'Abrir sessão'}
                            </Button>
                        </Stack>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}