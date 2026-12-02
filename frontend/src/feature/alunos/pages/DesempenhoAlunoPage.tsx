import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
    Alert,
    Box,
    Button,
    Card,
    CardActionArea,
    CardContent,
    CircularProgress,
    IconButton,
    LinearProgress,
    Stack,
    Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';

import ResultadosAlunoDialog from '../components/ResultadosAlunoDialog';
import {
    desempenhoService,
    type DadosDesempenho,
    type TurmaDesempenho,
} from '../../../shared/services/desempenhoService';

import {
    frequenciaService,
    type FrequenciaResponse,
} from '../../../shared/services/frequenciaService';



function formatarNumero(valor: number | null): string {
    return valor === null
        ? '—'
        : valor.toLocaleString('pt-BR', {
            maximumFractionDigits: 1,
        });
}

function media(valores: number[]): number | null {
    return valores.length
        ? valores.reduce((total, valor) => total + valor, 0) /
        valores.length
        : null;
}

function calcularResumo(
    turmas: TurmaDesempenho[],
    frequenciaGeral?: FrequenciaResponse | null,
) {
    const notas: number[] = [];
    let notasComErro = false;

    for (const turma of turmas) {
        if (!turma.dados) {
            notasComErro = true;
            continue;
        }

        for (const problema of turma.dados.problemas) {
            if (problema.erro) {
                notasComErro = true;
            } else if (problema.nota !== null) {
                notas.push(problema.nota);
            }
        }
    }

    // Os cards passam uma turma. A página passa a frequência geral.
    const frequencia = frequenciaGeral === undefined
        ? turmas[0]?.dados?.frequencia ?? null
        : frequenciaGeral;

    return {
        media: notasComErro ? null : media(notas),
        avaliados: notasComErro ? null : notas.length,
        presenca:
            frequencia && frequencia.resumo.totalSessoes > 0
                ? frequencia.resumo.percentualFrequencia
                : null,
        incompleto: notasComErro || frequencia === null,
    };
}

function semestre(dataInicio: string): string {
    const [ano, mes] = dataInicio.split('-');

    if (!ano || !mes) {
        return 'Período não informado';
    }

    return `${ano}.${Number(mes) <= 6 ? 1 : 2}`;
}

function hojeLocal(): string {
    const hoje = new Date();

    return [
        hoje.getFullYear(),
        String(hoje.getMonth() + 1).padStart(2, '0'),
        String(hoje.getDate()).padStart(2, '0'),
    ].join('-');
}

function grupoDaTurma(
    item: TurmaDesempenho,
): 'vigente' | 'anterior' | 'outro' {
    if (!item.dados) {
        return 'outro';
    }

    const { dataInicioPeriodo, dataFimPeriodo } = item.dados.turma;
    const hoje = hojeLocal();

    if (!dataInicioPeriodo || !dataFimPeriodo) {
        return 'outro';
    }

    if (dataFimPeriodo < hoje) {
        return 'anterior';
    }

    if (dataInicioPeriodo <= hoje && dataFimPeriodo >= hoje) {
        return 'vigente';
    }

    return 'outro';
}

function Indicador({
    valor,
    rotulo,
    cor = 'var(--tutoria-link, #056ab5)',
}: {
    valor: string;
    rotulo: string;
    cor?: string;
}) {
    return (
        <Box
            sx={{
                flex: 1,
                minWidth: 0,
                textAlign: 'center',
                bgcolor: 'var(--tutoria-painel, #fff)',
                border: '1px solid var(--tutoria-borda, #e8eef5)',
                borderRadius: 2,
                px: 0.75,
                py: 1.5,
            }}
        >
            <Typography
                sx={{
                    color: cor,
                    fontSize: { xs: 20, sm: 26 },
                    fontWeight: 800,
                }}
            >
                {valor}
            </Typography>

            <Typography
                sx={{
                    color: 'var(--tutoria-texto-secundario, #475569)',
                    fontSize: 10,
                    mt: 0.5,
                }}
            >
                {rotulo}
            </Typography>
        </Box>
    );
}

function CardTurma({
    item,
    onResultados,
}: {
    item: TurmaDesempenho;
    onResultados: (dados: DadosDesempenho) => void;
}) {
    const dados = item.dados;

    if (!dados) {
        return (
            <Card variant="outlined" sx={{ borderRadius: 3 }}>
                <CardContent>
                    <Typography fontWeight={700}>{item.nome}</Typography>

                    <Alert severity="warning" sx={{ mt: 1 }}>
                        {item.erro}
                    </Alert>
                </CardContent>
            </Card>
        );
    }

    const resumo = calcularResumo([item]);
    const totalProblemas = dados.problemas.length;
    const progresso =
        resumo.avaliados !== null && totalProblemas > 0
            ? (resumo.avaliados / totalProblemas) * 100
            : 0;

    return (
        <Card
            variant="outlined"
            sx={{
                borderRadius: 3,
                borderColor: 'var(--tutoria-borda-info, #dceafa)',
                boxShadow: '0 3px 10px rgba(15, 23, 42, 0.03)',
            }}
        >
            <CardContent>
                <Typography
                    sx={{
                        color: 'var(--tutoria-texto, #14243b)',
                        fontWeight: 700,
                        fontSize: 14,
                    }}
                >
                    {dados.turma.nome}
                </Typography>

                <Typography
                    sx={{
                        color: 'var(--tutoria-texto-secundario, #64748b)',
                        fontSize: 11,
                        mt: 0.5,
                    }}
                >
                    {dados.turma.nomeDisciplina}
                    {' · '}
                    {semestre(dados.turma.dataInicioPeriodo)}
                </Typography>

                <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    <Indicador
                        valor={formatarNumero(resumo.media)}
                        rotulo="Média dos problemas"
                    />

                    <Indicador
                        valor={
                            resumo.presenca === null
                                ? '—'
                                : `${formatarNumero(resumo.presenca)}%`
                        }
                        rotulo="Presença registrada"
                        cor="var(--tutoria-texto-sucesso, #009b72)"
                    />

                    <Indicador
                        valor={
                            resumo.avaliados === null
                                ? '—'
                                : `${resumo.avaliados} de ${totalProblemas}`
                        }
                        rotulo="Problemas com nota"
                        cor="var(--tutoria-destaque, #fc5020)"
                    />
                </Stack>

                {resumo.avaliados !== null && totalProblemas > 0 && (
                    <LinearProgress
                        variant="determinate"
                        value={progresso}
                        aria-label="Proporção de problemas com nota"
                        sx={{
                            mt: 1.5,
                            height: 5,
                            borderRadius: 5,
                            bgcolor: 'var(--tutoria-superficie-sutil, #e2e8f0)',
                        }}
                    />
                )}

                {resumo.incompleto && (
                    <Typography
                        role="status"
                        variant="caption"
                        color="error"
                        display="block"
                        sx={{ mt: 1 }}
                    >
                        Alguns dados não puderam ser carregados.
                    </Typography>
                )}

                <Stack spacing={1} sx={{ mt: 2 }}>
                    <Button
                        variant="contained"
                        disableElevation
                        fullWidth
                        onClick={() => onResultados(dados)}
                    >
                        Ver resultados
                    </Button>

                    <Button
                        component={RouterLink}
                        to={`/aluno/turmas/${item.id}/sessoes`}
                        variant="outlined"
                        fullWidth
                    >
                        Ver sessões tutoriais
                    </Button>
                </Stack>
            </CardContent>
        </Card>
    );
}

function CardModuloAnterior({
    item,
    onResultados,
}: {
    item: TurmaDesempenho;
    onResultados: (dados: DadosDesempenho) => void;
}) {
    const dados = item.dados;

    if (!dados) {
        return (
            <Card variant="outlined" sx={{ borderRadius: 3 }}>
                <CardContent>
                    <Typography fontWeight={700}>{item.nome}</Typography>

                    <Alert severity="warning" sx={{ mt: 1 }}>
                        {item.erro}
                    </Alert>
                </CardContent>
            </Card>
        );
    }

    const resumo = calcularResumo([item]);
    const titulo =
        `${semestre(dados.turma.dataInicioPeriodo)} - ` +
        dados.turma.nomeDisciplina;

    return (
        <Card
            variant="outlined"
            sx={{
                borderRadius: 3,
                borderColor: 'var(--tutoria-borda, #e8eef5)',
                boxShadow: '0 3px 10px rgba(15, 23, 42, 0.03)',
            }}
        >
            <CardActionArea
                onClick={() => onResultados(dados)}
                aria-label={`Ver resultados de ${titulo}`}
            >
                <CardContent>
                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        spacing={1}
                    >
                        <Typography
                            sx={{
                                color: 'var(--tutoria-texto, #14243b)',
                                fontWeight: 700,
                                fontSize: 14,
                            }}
                        >
                            {titulo}
                        </Typography>

                        <ExpandMoreIcon
                            fontSize="small"
                            sx={{ color: 'var(--tutoria-texto-secundario, #64748b)', flexShrink: 0 }}
                        />
                    </Stack>

                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        spacing={1}
                        sx={{ mt: 1 }}
                    >
                        <Typography sx={{ color: 'var(--tutoria-texto-secundario, #475569)', fontSize: 12 }}>
                            Média Final:{' '}
                            <Box
                                component="span"
                                sx={{ color: 'var(--tutoria-texto-sucesso, #009b72)', fontWeight: 700 }}
                            >
                                {resumo.media === null
                                    ? '—'
                                    : `${formatarNumero(resumo.media)} / 10`}
                            </Box>
                        </Typography>

                        <Typography sx={{ color: 'var(--tutoria-texto-secundario, #475569)', fontSize: 12 }}>
                            Frequência:{' '}
                            <Box
                                component="span"
                                sx={{ color: 'var(--tutoria-texto, #14243b)', fontWeight: 700 }}
                            >
                                {resumo.presenca === null
                                    ? '—'
                                    : `${formatarNumero(resumo.presenca)}%`}
                            </Box>
                        </Typography>
                    </Stack>

                    {resumo.incompleto && (
                        <Typography
                            role="status"
                            variant="caption"
                            color="error"
                            display="block"
                            sx={{ mt: 1 }}
                        >
                            Alguns dados não puderam ser carregados.
                        </Typography>
                    )}
                </CardContent>
            </CardActionArea>
        </Card>
    );
}

export default function DesempenhoAlunoPage() {
    const navigate = useNavigate();
    const [turmas, setTurmas] = useState<TurmaDesempenho[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [tentativa, setTentativa] = useState(0);
    const [frequenciaGeral, setFrequenciaGeral] =
        useState<FrequenciaResponse | null>(null);
    const [selecionada, setSelecionada] =
        useState<DadosDesempenho | null>(null);

    useEffect(() => {
        let cancelado = false;

        setCarregando(true);
        setErro('');
        setTurmas([]);
        setSelecionada(null);
        setFrequenciaGeral(null);

        async function carregar() {
            const [resultadoTurmas, resultadoFrequencia] =
                await Promise.allSettled([
                    desempenhoService.carregar(),
                    frequenciaService.buscarGeral(),
                ]);

            if (cancelado) return;

            if (resultadoTurmas.status === 'fulfilled') {
                setTurmas(resultadoTurmas.value);
            } else {
                setErro(
                    'Não foi possível carregar seu desempenho. Tente novamente.',
                );
            }

            if (resultadoFrequencia.status === 'fulfilled') {
                setFrequenciaGeral(resultadoFrequencia.value);
            }

            setCarregando(false);
        }

        void carregar();

        return () => {
            cancelado = true;
        };
    }, [tentativa]);

    const resumo = calcularResumo(turmas, frequenciaGeral);

    const grupos = [
        { id: 'vigente', titulo: 'Semestre vigente' },
        { id: 'anterior', titulo: 'Módulos anteriores' },
        { id: 'outro', titulo: 'Outras turmas' },
    ] as const;

    return (
        <Box
            sx={{
                width: '100%',
                maxWidth: 720,
                mx: 'auto',
                px: { xs: 1.5, sm: 3 },
                py: 2,
                boxSizing: 'border-box',
            }}
        >
            <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
                sx={{ mb: 2 }}
            >
                <Stack direction="row" spacing={0.5} alignItems="center">
                    <IconButton
                        aria-label="Voltar"
                        onClick={() => navigate(-1)}
                        color="primary"
                        size="small"
                    >
                        <ArrowBackRoundedIcon />
                    </IconButton>
                    <Typography
                        component="h1"
                        sx={{
                            color: 'primary.main',
                            fontWeight: 800,
                            fontSize: 22,
                        }}
                    >
                        Desempenho
                    </Typography>
                </Stack>

                <Button
                    disabled={carregando}
                    onClick={() => setTentativa(valor => valor + 1)}
                >
                    Atualizar
                </Button>
            </Stack>

            {carregando ? (
                <Stack
                    role="status"
                    spacing={2}
                    alignItems="center"
                    sx={{ py: 5 }}
                >
                    <CircularProgress size={30} />
                    <Typography color="text.secondary">
                        Carregando seu desempenho…
                    </Typography>
                </Stack>
            ) : erro ? (
                <Alert
                    severity="error"
                    action={
                        <Button
                            color="inherit"
                            onClick={() => setTentativa(valor => valor + 1)}
                        >
                            Tentar novamente
                        </Button>
                    }
                >
                    {erro}
                </Alert>
            ) : turmas.length === 0 ? (
                <Alert severity="info">
                    Você ainda não possui turmas para consultar.
                </Alert>
            ) : (
                <>
                    <Typography
                        component="h2"
                        sx={{
                            color: 'var(--tutoria-texto, #374151)',
                            fontSize: 12,
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            mb: 1,
                        }}
                    >
                        Métricas acumuladas
                    </Typography>

                    <Stack direction="row" spacing={1}>
                        <Indicador
                            valor={formatarNumero(resumo.media)}
                            rotulo="Média dos problemas"
                        />

                        <Indicador
                            valor={
                                resumo.presenca === null
                                    ? '—'
                                    : `${formatarNumero(resumo.presenca)}%`
                            }
                            rotulo="Presença registrada"
                            cor="var(--tutoria-texto-sucesso, #009b72)"
                        />

                        <Indicador
                            valor={formatarNumero(resumo.avaliados)}
                            rotulo="Problemas com nota"
                            cor="var(--tutoria-destaque, #fc5020)"
                        />
                    </Stack>
                    <Typography
                        variant="caption"
                        color="text.secondary"
                        display="block"
                        sx={{ mt: 1 }}
                    >
                        Média simples das notas disponíveis por problema.
                        Presença nas sessões concluídas consultadas.
                        “—” indica ausência de dados suficientes.
                    </Typography>

                    {resumo.incompleto && (
                        <Alert severity="warning" sx={{ mt: 2 }}>
                            Algumas consultas falharam. Os indicadores afetados
                            não foram calculados. Use “Atualizar” para tentar novamente.
                        </Alert>
                    )}

                    {grupos.map(grupo => {
                        const itens = turmas
                            .filter(item => grupoDaTurma(item) === grupo.id)
                            .sort((a, b) =>
                                (b.dados?.turma.dataInicioPeriodo ?? '')
                                    .localeCompare(
                                        a.dados?.turma.dataInicioPeriodo ?? '',
                                    ),
                            );

                        if (!itens.length) {
                            return null;
                        }

                        return (
                            <Box
                                component="section"
                                aria-labelledby={`grupo-${grupo.id}`}
                                key={grupo.id}
                                sx={{ mt: 3 }}
                            >
                                <Typography
                                    component="h2"
                                    id={`grupo-${grupo.id}`}
                                    sx={{
                                        color: 'var(--tutoria-texto, #374151)',
                                        fontSize: 12,
                                        fontWeight: 800,
                                        textTransform: 'uppercase',
                                        mb: 1,
                                    }}
                                >
                                    {grupo.titulo}
                                </Typography>

                                <Stack spacing={1.5}>
                                    {itens.map(item =>
                                        grupo.id === 'anterior' ? (
                                            <CardModuloAnterior
                                                key={item.id}
                                                item={item}
                                                onResultados={setSelecionada}
                                            />
                                        ) : (
                                            <CardTurma
                                                key={item.id}
                                                item={item}
                                                onResultados={setSelecionada}
                                            />
                                        ),
                                    )}
                                </Stack>
                            </Box>
                        );
                    })}
                </>
            )}

            {selecionada && (
                <ResultadosAlunoDialog
                    dados={selecionada}
                    onClose={() => setSelecionada(null)}
                />
            )}
        </Box>
    );
}