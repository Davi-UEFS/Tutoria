import { Avatar, Box, Button, Dialog, Stack, Typography } from '@mui/material';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import type { Sessao } from '../../../shared/services/sessaoService';

export interface FeedbackSelecionado {
    sessao: Sessao;
    numero: string;
    problema: string;
    tutorNome: string;
    tutorFotoPerfilUrl: string | null;
    texto: string | null;
}

interface FeedbackIndividualDialogProps {
    feedback: FeedbackSelecionado | null;
    onClose: () => void;
}

function formatarDataSessao(data: string): string {
    const valor = new Date(data);
    return Number.isNaN(valor.getTime())
        ? data
        : valor.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export default function FeedbackIndividualDialog({ feedback, onClose }: FeedbackIndividualDialogProps) {
    return (
        <Dialog
            open={Boolean(feedback)}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            aria-labelledby="feedback-individual-tutor"
            slotProps={{
                paper: {
                    sx: {
                        width: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 48px)' },
                        maxWidth: 715,
                        m: { xs: 1.5, sm: 3 },
                    },
                },
            }}
        >
            {feedback && (
                <Box sx={{ p: { xs: 2, sm: 3 }, fontFamily: 'Poppins, sans-serif' }}>
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={{ xs: 2, sm: 3 }}
                        alignItems={{ xs: 'stretch', sm: 'flex-start' }}
                    >
                        <Stack
                            direction="row"
                            spacing={{ xs: 1.5, sm: 3 }}
                            alignItems="flex-start"
                            sx={{ flex: 1, minWidth: 0 }}
                        >
                            <Avatar
                                src={feedback.tutorFotoPerfilUrl ?? undefined}
                                alt={feedback.tutorNome}
                                sx={{
                                    width: { xs: 44, sm: 78 },
                                    height: { xs: 44, sm: 78 },
                                    flexShrink: 0,
                                    backgroundColor: 'var(--tutoria-fundo-sucesso, #eafbf2)',
                                    color: 'var(--tutoria-texto-sucesso, #15795b)',
                                    fontWeight: 700,
                                }}
                            >
                                {feedback.tutorNome.charAt(0).toUpperCase()}
                            </Avatar>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography
                                    id="feedback-individual-tutor"
                                    component="h2"
                                    sx={{
                                        fontSize: { xs: 18, sm: 27 },
                                        fontWeight: 700,
                                        lineHeight: 1.18,
                                        color: 'var(--tutoria-texto, #102137)',
                                        overflowWrap: 'anywhere',
                                    }}
                                >
                                {feedback.tutorNome}
                                </Typography>
                                <Typography
                                    sx={{
                                        mt: 0.75,
                                        fontSize: { xs: 14, sm: 21 },
                                        lineHeight: 1.35,
                                        color: 'var(--tutoria-texto-secundario, #46505d)',
                                    }}
                                >
                                    Tutor(a) da turma
                                </Typography>
                            </Box>
                        </Stack>
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                alignSelf: { xs: 'stretch', sm: 'flex-start' },
                                px: { xs: 1.5, sm: 0 },
                                py: { xs: 1, sm: 0.5 },
                                borderRadius: 2,
                                backgroundColor: { xs: 'var(--tutoria-superficie-sutil, #f4f8fc)', sm: 'transparent' },
                                color: 'var(--tutoria-texto-secundario, #46505d)',
                            }}
                        >
                            <CalendarTodayOutlinedIcon sx={{ fontSize: { xs: 17, sm: 18 }, color: 'var(--tutoria-link, #0568b4)' }} />
                            <Typography
                                component="time"
                                sx={{
                                    fontSize: { xs: 14, sm: 16 },
                                    fontWeight: 600,
                                    lineHeight: 1.3,
                                }}
                            >
                                {formatarDataSessao(feedback.sessao.dataPlanejada)}
                            </Typography>
                        </Box>
                    </Stack>
                    <Box sx={{ height: 1, my: { xs: 2, sm: 3 }, backgroundColor: 'var(--tutoria-superficie-sutil, #eef1f4)' }} />
                    <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap">
                        <Box sx={{ px: 1.75, py: 0.8, borderRadius: 2, backgroundColor: 'var(--tutoria-superficie-sutil, #f0f3f7)', color: 'var(--tutoria-texto-secundario, #44536a)', fontSize: { xs: 12, sm: 17 }, lineHeight: 1.3, fontWeight: 700, overflowWrap: 'anywhere' }}>
                            SESSÃO {feedback.numero} - {feedback.problema.toUpperCase()}
                        </Box>
                        <Box sx={{ px: 1.75, py: 0.8, borderRadius: 2, backgroundColor: 'var(--tutoria-fundo-info, #edf7ff)', color: 'var(--tutoria-link, #006bb4)', fontSize: { xs: 12, sm: 17 }, lineHeight: 1.3, fontWeight: 700 }}>
                            PRIVADO
                        </Box>
                    </Stack>
                    <Typography sx={{ mt: { xs: 2, sm: 3 }, fontSize: { xs: 16, sm: 24 }, lineHeight: 1.55, color: 'var(--tutoria-texto-secundario, #404b57)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                        {feedback.texto?.trim() || 'Nenhum feedback individual foi registrado até o momento.'}
                    </Typography>
                    <Stack direction="row" justifyContent="flex-end" sx={{ mt: { xs: 2, sm: 2.5 } }}>
                        <Button onClick={onClose} sx={{ fontWeight: 700, px: 2 }}>
                            Fechar
                        </Button>
                    </Stack>
                </Box>
            )}
        </Dialog>
    );
}
