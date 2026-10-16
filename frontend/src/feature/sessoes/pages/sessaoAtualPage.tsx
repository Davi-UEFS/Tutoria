import { useEffect, useState } from 'react';
import {
    Box, Stack, Button, Typography,
    Dialog, DialogTitle, DialogContent, Alert, CircularProgress
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { useParams, NavLink } from 'react-router-dom';

import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { ProblemaDropdown } from '../components/ProblemaDropdown';
import { SessaoHeader } from '../components/SessaoHeader';
import { SessaoAlunoCard, type Aluno } from '../components/SessaoAlunoCard';

import {
    criarSessao,
    listarSessoesPorProblema,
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
    const base = `/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState<string>('');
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

    useEffect(() => {
        if (!turmaId || turmaId === "undefined") {
            setErro('Não foi possível identificar a turma.');
            setCarregando(false);
            return;
        }

        async function carregarDados() {
            try {
                setCarregando(true);
                setErro(null);

                const listaProblemas = await buscarProblemasPorTurma(turmaId!);
                setProblemas(listaProblemas);

                const [resultados, listaAlunos, turmaData] = await Promise.all([
                    Promise.all(
                        listaProblemas.map(async (problema) => {
                            const pagina = await listarSessoesPorProblema(problema.id);
                            return {
                                problema,
                                sessoes: pagina.content
                            };
                        })
                    ),
                    turmaService.listarAlunosDaTurma(turmaId!), // Usando a função corrigida
                    turmaService.buscarPorId(turmaId!)
                ]);

                // Mapeia AlunoTurmaDTO para o formato Aluno esperado pelo componente
                const alunosFormatados = listaAlunos.map(a => ({
                    id: a.id,
                    nome: a.nome,
                    // Garante que não falha se faltar a foto
                    avatarUrl: a.fotoPerfilUrl || '' 
                }));

                setAlunos(alunosFormatados);
                setNomeTurma(turmaData.nome);

                const atual = resultados
                    .flatMap(({ problema, sessoes }) =>
                        sessoes
                            .filter(s => s.status === 'EM_ANDAMENTO')
                            .map(s => ({ sessao: s, problema }))
                    )[0];

                if (atual) {
                    setSessao(atual.sessao);

                    const sessoesDoProblema = resultados
                        .find(r => r.problema.id === atual.sessao.problemaId)
                        ?.sessoes ?? [];

                    const ordenadas = [...sessoesDoProblema].sort(
                        (a, b) =>
                            new Date(a.dataPlanejada).getTime() -
                            new Date(b.dataPlanejada).getTime()
                    );

                    setNumeroSessao(ordenadas.findIndex(s => s.id === atual.sessao.id) + 1);
                } else {
                    setSessao(null);
                    setNumeroSessao(0);
                }
            } catch (error) {
                setErro(error instanceof Error ? error.message : 'Não foi possível carregar a sessão atual.');
            } finally {
                setCarregando(false);
            }
        }

        carregarDados();
    }, [turmaId]);

    const handleCloseDialog = () => {
        if (criando) return;
        setSessaoCriacao(false);
        setProblemaId('');
        setFazAutoavaliacao(false);
        setFazAvaliacaoPar(false);
        setErro(null);
    };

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

            const novaSessao = await criarSessao({
                problema: problemaId,
                dataPlanejada: dataAtual,
                status: 'EM_ANDAMENTO',
                autoavaliacao: fazAutoavaliacao,
                avaliacaoPares: fazAvaliacaoPar
            });

            setSessao(novaSessao);

            const pagina = await listarSessoesPorProblema(problemaId);
            const ordenadas = [...pagina.content].sort(
                (a, b) => new Date(a.dataPlanejada).getTime() - new Date(b.dataPlanejada).getTime()
            );

            setNumeroSessao(ordenadas.findIndex(s => s.id === novaSessao.id) + 1);
            setSessaoCriacao(false);
            setProblemaId('');
        } catch (error) {
            setErro(error instanceof Error ? error.message : 'Ocorreu um erro ao criar a sessão.');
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

                <Stack sx={{ maxWidth: '450px', margin: '0 auto', mt: 4, px: 2, alignItems: 'stretch' }}>

                    {erro && !sessaoCriacao && (
                        <Alert severity="error" sx={{ width: '100%', mb: 2 }}>{erro}</Alert>
                    )}

                    {carregando ? (
                        <Box sx={{ margin: "48px 0", textAlign: "center", color: "#7c8a9c", width: "100%" }}>
                            <CircularProgress size={30} sx={{ color: "#7c8a9c" }} />
                        </Box>
                    ) : sessao ? (
                        <Box sx={{ width: '100%' }}>
                            <SessaoHeader
                                titulo={`Sessão ${numeroSessao}`}
                                data={formatarData(sessao.dataPlanejada)}
                                hora="Em andamento"
                                onIniciarAvaliacao={() => { }}
                            />

                            <Box sx={{ mt: 3, width: '100%' }}>
                                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: '14px', mb: 2 }}>
                                    Alunos da Turma
                                </Typography>

                                {alunos.length > 0 ? (
                                    alunos.map(aluno => (
                                        <SessaoAlunoCard key={aluno.id} aluno={aluno} />
                                    ))
                                ) : (
                                    <Typography sx={{ color: 'text.secondary', fontSize: '14px' }}>
                                        Nenhum aluno encontrado para esta turma.
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    ) : (
                        <Stack sx={{ width: '100%', alignItems: 'center', mt: 2 }}>
                            <Typography sx={{ margin: "48px 0 24px", textAlign: "center", color: "#7c8a9c", fontFamily: "'Poppins', sans-serif" }}>
                                Não há nenhuma sessão em andamento.
                            </Typography>

                            <Button
                                fullWidth
                                variant="contained"
                                startIcon={<Add />}
                                onClick={() => { setErro(null); setSessaoCriacao(true); }}
                                sx={{ maxWidth: '360px', fontFamily: "'Poppins', sans-serif", fontWeight: 500 }}
                            >
                                Abrir nova sessão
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