import { useEffect, useState } from 'react';
import {
    Alert,
    Box,
    Typography,
    Stack,
    CircularProgress,
    Select,
    MenuItem,
} from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { useParams, NavLink } from 'react-router-dom';

import type { ProblemaOption } from '../../sessoes/components/ProblemaDropdown';
import {
    type Sessao,
    listarSessoesPorTurma,
} from '../../sessoes/services/sessaoService';
import { buscarProblemasPorTurma } from '../../problemas/services/problemasService';
import { turmaService } from '../../turmas/services/turmaService';
import FeedbackIndividualDialog, {
    type FeedbackSelecionado,
} from '../components/FeedbackIndividualDialog';
import {
    buscarMeuFeedback,
    type MeuFeedbackResponse,
} from '../services/feedbackIndividualService';
import {
    frequenciaService,
    type ItemFrequencia,
} from '../services/frequenciaService';
import { SessaoCard } from '../../../shared/components/SessaoCard';

import '../../turmas/pages/SalaGeralPage.css';

const ABAS = [
    { rotulo: 'Geral', caminho: '' },
    { rotulo: 'Problemas', caminho: '/problemas' },
    { rotulo: 'Sessões', caminho: '/sessoes' },
    { rotulo: 'Turma', caminho: '/integrantes' },
];

export default function SalaSessoesPageAluno() {
    const { turmaId } = useParams<{ turmaId: string }>();
    const base = `/aluno/turmas/${turmaId}`;

    const [nomeTurma, setNomeTurma] = useState('');
    const [nomeTutor, setNomeTutor] = useState('Tutor(a)');
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [problemas, setProblemas] = useState<ProblemaOption[]>([]);

    const [feedbacks, setFeedbacks] = useState<
        Record<string, MeuFeedbackResponse>
    >({});

    const [frequencias, setFrequencias] = useState<
        Record<string, ItemFrequencia>
    >({});

    const [feedbackSelecionado, setFeedbackSelecionado] =
        useState<FeedbackSelecionado | null>(null);

    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState<string | null>(null);
    const [erroPresencas, setErroPresencas] = useState(false);
    const [erroFeedbacks, setErroFeedbacks] = useState(false);
    const [filtroProblema, setFiltroProblema] = useState('');

    useEffect(() => {
        let cancelado = false;

        async function carregarDados() {
            setCarregando(true);
            setErro(null);
            setErroPresencas(false);
            setErroFeedbacks(false);
            setFrequencias({});
            setFeedbacks({});
            setSessoes([]);
            setProblemas([]);
            setNomeTurma('');
            setNomeTutor('Tutor(a)');
            setFiltroProblema('');
            setFeedbackSelecionado(null);

            if (!turmaId) {
                setErro('Turma não informada.');
                setCarregando(false);
                return;
            }

            try {
                const [pagina, dadosProblemas, turmaData, frequencia] =
                    await Promise.all([
                        listarSessoesPorTurma(turmaId),
                        buscarProblemasPorTurma(turmaId),
                        turmaService.buscarPorId(turmaId),
                        frequenciaService
                            .buscarPorTurma(turmaId)
                            .catch(() => null),
                    ]);

                if (cancelado) return;

                setSessoes(pagina.content);
                setNomeTurma(turmaData.nome);
                setNomeTutor(turmaData.professorNome || 'Tutor(a)');

                setProblemas(
                    dadosProblemas.map(problema => ({
                        id: problema.id,
                        titulo: problema.titulo,
                    })),
                );

                setFrequencias(
                    Object.fromEntries(
                        (frequencia?.historico ?? []).map(item => [
                            item.sessaoId,
                            item,
                        ]),
                    ),
                );

                setErroPresencas(frequencia === null);

                const concluidas = pagina.content.filter(
                    sessao => sessao.status === 'CONCLUIDA',
                );

                const consultas = await Promise.allSettled(
                    concluidas.map(async sessao => ({
                        id: sessao.id,
                        feedback: await buscarMeuFeedback(sessao.id),
                    })),
                );

                if (cancelado) return;

                setFeedbacks(
                    Object.fromEntries(
                        consultas
                            .filter(
                                (
                                    consulta,
                                ): consulta is PromiseFulfilledResult<{
                                    id: string;
                                    feedback: MeuFeedbackResponse;
                                }> => consulta.status === 'fulfilled',
                            )
                            .map(consulta => [
                                consulta.value.id,
                                consulta.value.feedback,
                            ]),
                    ),
                );

                setErroFeedbacks(
                    consultas.some(
                        consulta => consulta.status === 'rejected',
                    ),
                );
            } catch (error) {
                if (cancelado) return;

                setErro(
                    error instanceof Error
                        ? error.message
                        : 'Erro ao carregar as sessões.',
                );
            } finally {
                if (!cancelado) {
                    setCarregando(false);
                }
            }
        }

        void carregarDados();

        return () => {
            cancelado = true;
        };
    }, [turmaId]);

    const sessoesOrdenadas = [...sessoes]
        .filter(
            sessao =>
                !filtroProblema ||
                sessao.problemaId === filtroProblema,
        )
        .sort((a, b) =>
            a.dataPlanejada.localeCompare(b.dataPlanejada),
        );

    return (
        <div className="sala">
            <div className="sala__conteudo">
                <div className="titulo-linha">
                    <h1 className="titulo-linha__nome">
                        {nomeTurma || (carregando ? 'Carregando...' : 'Turma')}
                    </h1>

                    <nav className="abas" aria-label="Seções da turma">
                        {ABAS.map(aba => (
                            <NavLink
                                key={aba.rotulo}
                                to={`${base}${aba.caminho}`}
                                end
                                className={
                                    aba.caminho === '/sessoes'
                                        ? 'aba aba--ativa'
                                        : 'aba'
                                }
                            >
                                {aba.rotulo}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <Stack
                    sx={{
                        maxWidth: {
                            xs: '450px',
                            md: '900px',
                        },
                        margin: '0 auto',
                        mt: 4,
                        px: 2,
                        alignItems: 'stretch',
                    }}
                >
                    {erro && (
                        <Alert
                            severity="error"
                            sx={{ width: '100%', mb: 2 }}
                            onClose={() => setErro(null)}
                        >
                            {erro}
                        </Alert>
                    )}

                    {erroPresencas && (
                        <Alert
                            severity="warning"
                            sx={{ width: '100%', mb: 2 }}
                        >
                            Não foi possível consultar a frequência
                            das sessões.
                        </Alert>
                    )}

                    {erroFeedbacks && (
                        <Alert
                            severity="warning"
                            sx={{ width: '100%', mb: 2 }}
                        >
                            Não foi possível consultar notas e feedbacks
                            de todas as sessões concluídas.
                        </Alert>
                    )}

                    <Stack
                        direction="row"
                        sx={{
                            width: '100%',
                            justifyContent: 'flex-start',
                            alignItems: 'center',
                            mb: 2,
                        }}
                    >
                        <CalendarMonthIcon
                            sx={{
                                mr: 1,
                                color: 'text.secondary',
                            }}
                        />

                        <Typography
                            sx={{
                                fontFamily: "'Poppins', sans-serif",
                                fontWeight: 600,
                                fontSize: '16px',
                                color: '#0B1C30',
                            }}
                        >
                            Todas as Sessões
                        </Typography>
                    </Stack>

                    <Select
                        fullWidth
                        displayEmpty
                        value={filtroProblema}
                        onChange={event =>
                            setFiltroProblema(event.target.value)
                        }
                        sx={{
                            mb: 3,
                            height: '40px',
                            borderRadius: '8px',
                            fontFamily: "'Poppins', sans-serif",
                            fontSize: '14px',
                            color: '#3F4850',
                            backgroundColor: '#fff',
                        }}
                    >
                        <MenuItem value="">
                            Todos os problemas
                        </MenuItem>

                        {problemas.map(problema => (
                            <MenuItem
                                key={problema.id}
                                value={problema.id}
                            >
                                {problema.titulo}
                            </MenuItem>
                        ))}
                    </Select>

                    {carregando ? (
                        <Box
                            sx={{
                                margin: '48px 0',
                                textAlign: 'center',
                                color: '#7c8a9c',
                                width: '100%',
                            }}
                        >
                            <CircularProgress
                                size={30}
                                sx={{ color: '#7c8a9c' }}
                            />
                        </Box>
                    ) : erro ? null : sessoesOrdenadas.length === 0 ? (
                        <Typography
                            sx={{
                                margin: '48px 0',
                                textAlign: 'center',
                                color: '#7c8a9c',
                                width: '100%',
                                fontFamily: "'Poppins', sans-serif",
                            }}
                        >
                            Nenhuma sessão encontrada.
                        </Typography>
                    ) : (
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: {
                                    xs: '1fr',
                                    md: 'repeat(2, 1fr)',
                                },
                                gap: 2,
                                width: '100%',
                                justifyContent: 'center',
                            }}
                        >
                            {sessoesOrdenadas.map((sessao, index) => {
                                const numero = String(index + 1)
                                    .padStart(2, '0');

                                const problema =
                                    problemas.find(
                                        item =>
                                            item.id === sessao.problemaId,
                                    )?.titulo ?? 'Problema';

                                const concluida =
                                    sessao.status === 'CONCLUIDA';

                                const resultado = feedbacks[sessao.id];
                                const frequencia = frequencias[sessao.id];

                                const resultadoCard = frequencia
                                    ? {
                                        presente: frequencia.presente,
                                        faltaJustificada:
                                            frequencia.faltaJustificada,
                                        notaSessaoFinal:
                                            resultado?.notaSessaoFinal,
                                    }
                                    : undefined;

                                const podeAbrir =
                                    concluida && resultado?.presente;

                                const card = (
                                    <SessaoCard
                                        sessao={sessao}
                                        titulo={`Sessão ${numero}`}
                                        nomeProblema={problema}
                                        resultadoAluno={
                                            concluida
                                                ? resultadoCard
                                                : undefined
                                        }
                                    />
                                );

                                return (
                                    <Box
                                        key={sessao.id}
                                        sx={{ width: '100%' }}
                                    >
                                        {podeAbrir ? (
                                            <Box
                                                component="button"
                                                type="button"
                                                onClick={() =>
                                                    setFeedbackSelecionado({
                                                        sessao,
                                                        numero,
                                                        problema,
                                                        tutorNome: nomeTutor,
                                                        texto:
                                                            resultado.feedbackIndividual,
                                                    })
                                                }
                                                aria-label={
                                                    `Ver feedback individual ` +
                                                    `da sessão ${numero}`
                                                }
                                                sx={{
                                                    width: '100%',
                                                    p: 0,
                                                    border: 0,
                                                    borderRadius: 2,
                                                    background: 'none',
                                                    textAlign: 'left',
                                                    cursor: 'pointer',
                                                    '&:focus-visible': {
                                                        outline:
                                                            '3px solid #fc5020',
                                                        outlineOffset: 2,
                                                    },
                                                }}
                                            >
                                                {card}
                                            </Box>
                                        ) : (
                                            card
                                        )}

                                        {concluida && !frequencia && (
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{ mt: 1 }}
                                            >
                                                {erroPresencas
                                                    ? 'Frequência indisponível.'
                                                    : 'Nenhuma frequência registrada para esta sessão.'}
                                            </Typography>
                                        )}
                                    </Box>
                                );
                            })}
                        </Box>
                    )}
                </Stack>

                <FeedbackIndividualDialog
                    feedback={feedbackSelecionado}
                    onClose={() => setFeedbackSelecionado(null)}
                />
            </div>
        </div>
    );
}