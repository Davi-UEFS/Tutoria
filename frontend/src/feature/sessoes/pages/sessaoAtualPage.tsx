import { useEffect, useState } from 'react';
import {
    Box, IconButton, Stack, Button, Typography,
    Dialog, DialogTitle, DialogContent, Alert
} from '@mui/material';
import MenuIcon from "@mui/icons-material/Menu";
import { Add } from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';

import VerticalLogo from '../../../shared/components/VerticalLogo';
import Header from '../../../shared/components/AppScreenHeader';
import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { ProblemaDropdown } from '../components/ProblemaDropdown';
import { SessaoHeader } from '../components/SessaoHeader';
import { SessaoAlunoCard, type Aluno } from '../components/SessaoAlunoCard'; // Importação do AlunoCard

import {
    criarSessao,
    listarSessoesPorProblema,
    type Sessao
} from '../services/sessaoService';
import {
    buscarProblemasPorTurma,
    type Problema
} from '../services/problemaService';
import { api } from '../../../shared/services/api'; // Para fazer a chamada dos alunos

export default function VerSessaoPage() {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();

    const [sessao, setSessao] = useState<Sessao | null>(null);
    const [numeroSessao, setNumeroSessao] = useState(0);
    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [alunos, setAlunos] = useState<Aluno[]>([]); // Estado para os alunos
    const [problemaId, setProblemaId] = useState('');
    const [sessaoCriacao, setSessaoCriacao] = useState(false);
    const [fazAutoavaliacao, setFazAutoavaliacao] = useState(false);
    const [fazAvaliacaoPar, setFazAvaliacaoPar] = useState(false);
    const [carregando, setCarregando] = useState(true);
    const [criando, setCriando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);

    // Função auxiliar para buscar alunos vinculados à turma
    const buscarAlunosPorTurma = async (id: string) => {
        try {
            // Ajuste a rota para a correta da sua API de listagem de alunos da turma
            const response = await api.get<Aluno[]>(`/api/turmas/${id}/alunos`);
            return response.data;
        } catch (error) {
            console.error("Erro ao buscar alunos da turma", error);
            return [];
        }
    };

    useEffect(() => {
        if (!turmaId) {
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

                // Busca paralela para resolver as sessoes do problema e os alunos da turma
                const [resultados, listaAlunos] = await Promise.all([
                    Promise.all(
                        listaProblemas.map(async (problema) => {
                            const pagina = await listarSessoesPorProblema(problema.id);
                            return {
                                problema,
                                sessoes: pagina.content
                            };
                        })
                    ),
                    buscarAlunosPorTurma(turmaId!)
                ]);
                
                setAlunos(listaAlunos);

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

                    setNumeroSessao(
                        ordenadas.findIndex(s => s.id === atual.sessao.id) + 1
                    );
                } else {
                    setSessao(null);
                    setNumeroSessao(0);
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
                (a, b) =>
                    new Date(a.dataPlanejada).getTime() -
                    new Date(b.dataPlanejada).getTime()
            );

            setNumeroSessao(
                ordenadas.findIndex(s => s.id === novaSessao.id) + 1
            );

            setSessaoCriacao(false);
            setProblemaId('');
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : 'Ocorreu um erro ao criar a sessão.'
            );
        } finally {
            setCriando(false);
        }
    };

    const formatarData = (data: string) => {
        const [ano, mes, dia] = data.split('-').map(Number);
        return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR');
    };

    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#FFFFFF' }}>
            <Box sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem 1.25rem',
                borderBottom: '1px solid #f0f0f0'
            }}>
                <VerticalLogo height={28} width={130} />
                <IconButton edge="end">
                    <MenuIcon sx={{ color: '#004d80' }} />
                </IconButton>
            </Box>

            <Stack sx={{
                maxWidth: '450px',
                margin: '0 auto',
                padding: '1rem',
                alignItems: 'center'
            }}>
                <Stack sx={{ width: '100%', alignItems: 'center' }}>
                    <Header
                        title="Sessão Atual"
                        onBack={() => navigate(-1)}
                    />
                </Stack>

                {erro && !sessaoCriacao && (
                    <Alert severity="error" sx={{ width: '100%', mt: 2 }}>
                        {erro}
                    </Alert>
                )}

                {carregando ? (
                    <Typography sx={{ mt: 3 }}>
                        Carregando sessão atual...
                    </Typography>
                ) : sessao ? (
                    <Box sx={{ width: '100%', mt: 2 }}>
                        <SessaoHeader
                            titulo={`Sessão ${numeroSessao}`}
                            data={formatarData(sessao.dataPlanejada)}
                            hora="Em andamento"
                            onIniciarAvaliacao={() => {}}
                        />
                        
                        {/* Listagem de Alunos */}
                        <Box sx={{ mt: 3, width: '100%' }}>
                            <Typography sx={{
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 600,
                                fontSize: '14px',
                                mb: 2
                            }}>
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
                        <Typography sx={{ mb: 2, color: 'text.secondary' }}>
                            Não há nenhuma sessão em andamento.
                        </Typography>

                        <Button
                            fullWidth
                            variant="contained"
                            startIcon={<Add />}
                            onClick={() => {
                                setErro(null);
                                setSessaoCriacao(true);
                            }}
                            sx={{ maxWidth: '360px' }}
                        >
                            <Typography sx={{
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 500,
                                fontSize: 14,
                                color: 'white'
                            }}>
                                Abrir nova sessão
                            </Typography>
                        </Button>
                    </Stack>
                )}
            </Stack>

            <Dialog
                open={sessaoCriacao}
                onClose={handleCloseDialog}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle sx={{ fontWeight: 'bold' }}>
                    Abrir nova sessão
                </DialogTitle>

                <DialogContent>
                    {erro && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {erro}
                        </Alert>
                    )}

                    <Stack sx={{ mb: 2 }}>
                        <Typography sx={{
                            fontFamily: "'Poppins', sans-serif",
                            fontWeight: 600,
                            fontSize: 14,
                            color: 'text.secondary'
                        }}>
                            Problema:
                        </Typography>

                        <ProblemaDropdown
                            problemas={problemas}
                            value={problemaId}
                            onChange={setProblemaId}
                        />
                    </Stack>

                    <Stack sx={{ mb: 2 }}>
                        <Typography sx={{
                            fontFamily: "'Poppins', sans-serif",
                            fontWeight: 600,
                            fontSize: 14,
                            color: 'text.secondary'
                        }}>
                            Habilitar Autoavaliação:
                        </Typography>

                        <SwitchComponent
                            checked={fazAutoavaliacao}
                            onChange={e => setFazAutoavaliacao(e.target.checked)}
                        />
                    </Stack>

                    <Stack sx={{ mb: 2 }}>
                        <Typography sx={{
                            fontFamily: "'Poppins', sans-serif",
                            fontWeight: 600,
                            fontSize: 14,
                            color: 'text.secondary'
                        }}>
                            Habilitar Avaliação em Pares:
                        </Typography>

                        <SwitchComponent
                            checked={fazAvaliacaoPar}
                            onChange={e => setFazAvaliacaoPar(e.target.checked)}
                        />
                    </Stack>

                    <Stack direction="row" sx={{
                        justifyContent: 'flex-end',
                        mt: 2,
                        gap: 1
                    }}>
                        <Button onClick={handleCloseDialog} disabled={criando}>
                            Cancelar
                        </Button>

                        <Button
                            onClick={handleCriarSessao}
                            variant="contained"
                            disabled={criando}
                        >
                            {criando ? 'Salvando...' : 'Abrir sessão'}
                        </Button>
                    </Stack>
                </DialogContent>
            </Dialog>
        </Box>
    );
}