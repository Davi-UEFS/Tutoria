import {
    Box,
    Button,
    Chip,
    Stack,
    Typography,
} from '@mui/material';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import PersonOffOutlinedIcon from '@mui/icons-material/PersonOffOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';

import type { Sessao } from '../../../shared/services/sessaoService';
import type { MeuFeedbackResponse } from '../../../shared/services/feedbackIndividualService';

interface SessaoResultadoCardProps {
    sessao: Sessao;
    titulo: string;
    nomeProblema: string;
    resultado?: MeuFeedbackResponse;
    onVerFeedback?: () => void;
}

const STATUS: Record<string, string> = {
    PLANEJADA: 'Planejada',
    EM_ANDAMENTO: 'Em andamento',
    CONCLUIDA: 'Concluída',
    ARQUIVADA: 'Arquivada',
};

function separarData(valor: string) {
    const data = new Date(`${valor.slice(0, 10)}T12:00:00Z`);

    if (Number.isNaN(data.getTime())) {
        return {
            mes: '—',
            dia: '—',
            completa: 'Data não informada',
        };
    }

    return {
        mes: data
            .toLocaleDateString('pt-BR', {
                month: 'short',
                timeZone: 'UTC',
            })
            .replace('.', '')
            .toUpperCase(),

        dia: data.toLocaleDateString('pt-BR', {
            day: '2-digit',
            timeZone: 'UTC',
        }),

        completa: data.toLocaleDateString('pt-BR', {
            timeZone: 'UTC',
        }),
    };
}

function formatarNota(nota: number): string {
    return nota.toLocaleString('pt-BR', {
        maximumFractionDigits: 2,
    });
}

export default function SessaoResultadoCard({
    sessao,
    titulo,
    nomeProblema,
    resultado,
    onVerFeedback,
}: SessaoResultadoCardProps) {
    const data = separarData(sessao.dataPlanejada);
    const concluida = sessao.status === 'CONCLUIDA';

    const presente = resultado?.presente === true;

    const justificada =
        resultado?.presente === false &&
        resultado.faltaJustificada === true;

    const nota = resultado?.notaSessaoFinal;

    const notaDisponivel =
        typeof nota === 'number' && Number.isFinite(nota);

    const temFeedback =
        Boolean(resultado?.feedbackIndividual?.trim()) &&
        Boolean(onVerFeedback);

    const rotuloPresenca = justificada
        ? 'Falta justificada'
        : presente
            ? 'Presente'
            : 'Ausente';

    const corPresenca = justificada
        ? 'var(--tutoria-texto-aviso, #946200)'
        : presente
            ? 'var(--tutoria-texto-sucesso, #087655)'
            : 'var(--tutoria-texto-secundario, #777777)';

    let rotuloNota = 'Nota indisponível';

    if (justificada) {
        rotuloNota = 'Fora da média';
    } else if (notaDisponivel) {
        rotuloNota = `Nota: ${formatarNota(nota)}`;
    } else if (presente && nota === null) {
        rotuloNota = 'Avaliação pendente';
    }

    return (
        <Box
            component="article"
            aria-label={`${titulo} — ${nomeProblema}`}
            sx={{
                width: '100%',
                boxSizing: 'border-box',
                bgcolor: 'var(--tutoria-superficie-sutil, #f2f2f2)',
                borderRadius: '22px',
                p: { xs: 2, sm: 2.5 },
                boxShadow: '0 2px 4px rgba(15, 23, 42, 0.03)',
            }}
        >
            <Stack
                direction="row"
                spacing={{ xs: 1.5, sm: 2 }}
                alignItems="flex-start"
            >
                <Box
                    aria-label={data.completa}
                    sx={{
                        width: { xs: 58, sm: 70 },
                        height: { xs: 64, sm: 74 },
                        flexShrink: 0,
                        bgcolor: 'var(--tutoria-fundo-info, #dce9ff)',
                        borderRadius: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--tutoria-link, #12658f)',
                    }}
                >
                    <Typography
                        sx={{
                            fontSize: 13,
                            fontWeight: 800,
                            lineHeight: 1.2,
                        }}
                    >
                        {data.mes}
                    </Typography>

                    <Typography
                        sx={{
                            fontSize: { xs: 28, sm: 32 },
                            fontWeight: 800,
                            lineHeight: 1.1,
                            mt: 0.25,
                        }}
                    >
                        {data.dia}
                    </Typography>
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        useFlexGap
                        flexWrap="wrap"
                        gap={1}
                    >
                        <Typography
                            component="h3"
                            sx={{
                                color: 'var(--tutoria-texto, #102137)',
                                fontWeight: 700,
                                fontSize: { xs: 18, sm: 22 },
                                lineHeight: 1.3,
                            }}
                        >
                            {titulo}
                        </Typography>

                        <Chip
                            size="small"
                            label={STATUS[sessao.status] ?? sessao.status}
                            sx={{
                                bgcolor: concluida ? 'var(--tutoria-fundo-info, #dce9ff)' : 'var(--tutoria-fundo-aviso, #ffeadb)',
                                color: concluida ? 'var(--tutoria-texto-sucesso, #087655)' : 'var(--tutoria-texto-aviso, #8b4a17)',
                                fontWeight: 800,
                                letterSpacing: 0.4,
                                '& .MuiChip-label': {
                                    px: 1.5,
                                },
                            }}
                        />
                    </Stack>

                    <Typography
                        sx={{
                            color: 'var(--tutoria-texto-secundario, #46505d)',
                            fontSize: { xs: 14, sm: 17 },
                            mt: 0.75,
                            overflowWrap: 'anywhere',
                        }}
                    >
                        {nomeProblema}
                    </Typography>
                </Box>
            </Stack>

            {concluida && resultado && (
                <>
                    <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        useFlexGap
                        flexWrap="wrap"
                        gap={1.5}
                        sx={{ mt: 3 }}
                    >
                        <Stack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            sx={{ color: corPresenca }}
                        >
                            {justificada ? (
                                <EventAvailableOutlinedIcon />
                            ) : presente ? (
                                <HowToRegOutlinedIcon />
                            ) : (
                                <PersonOffOutlinedIcon />
                            )}

                            <Typography
                                sx={{
                                    fontWeight: 700,
                                    fontSize: { xs: 16, sm: 18 },
                                }}
                            >
                                {rotuloPresenca}
                            </Typography>
                        </Stack>

                        <Chip
                            label={rotuloNota}
                            variant="outlined"
                            sx={{
                                bgcolor: justificada ? 'var(--tutoria-fundo-aviso, #fff8e8)' : 'var(--tutoria-fundo-info, #eff9ff)',
                                borderColor: justificada ? 'var(--tutoria-borda-aviso, #f4dfae)' : 'var(--tutoria-borda-info, #d7efff)',
                                color: justificada ? 'var(--tutoria-texto-aviso, #946200)' : 'var(--tutoria-link, #056ab5)',
                                fontSize: 14,
                                maxWidth: '100%',
                            }}
                        />
                    </Stack>

                    {temFeedback && (
                        <Box sx={{ mt: 2 }}>
                            <Button
                                size="small"
                                onClick={onVerFeedback}
                                sx={{
                                    px: 0,
                                    color: 'var(--tutoria-texto-sucesso, #087655)',
                                    fontWeight: 700,
                                }}
                            >
                                Ver feedback do tutor
                            </Button>
                        </Box>
                    )}
                </>
            )}

            {concluida && !resultado && (
                <Typography
                    role="status"
                    variant="body2"
                    sx={{ mt: 2.5, color: 'var(--tutoria-texto-secundario, #64748b)' }}
                >
                    Não foi possível consultar o resultado desta sessão.
                </Typography>
            )}
        </Box>
    );
}