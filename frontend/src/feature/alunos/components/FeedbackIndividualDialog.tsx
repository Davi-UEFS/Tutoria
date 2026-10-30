import { Box, Button, Dialog, Stack, Typography } from '@mui/material';
import type { Sessao } from '../../../shared/services/sessaoService';

export interface FeedbackSelecionado {
    sessao: Sessao;
    numero: string;
    problema: string;
    tutorNome: string;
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
            slotProps={{ paper: { sx: { m: 1.5, maxWidth: 715, borderRadius: '33px', border: '2px solid #0568b4', borderLeft: '8px solid #0568b4', overflow: 'visible' } } }}
        >
            {feedback && (
                <Box sx={{ p: { xs: 2.5, sm: 3.5 }, fontFamily: 'Poppins, sans-serif' }}>
                    <Stack direction="row" spacing={{ xs: 1.5, sm: 3 }} alignItems="flex-start">
                        <Box sx={{ width: { xs: 50, sm: 78 }, height: { xs: 50, sm: 78 }, flexShrink: 0, borderRadius: '50%', backgroundColor: '#eafbf2' }} />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography id="feedback-individual-tutor" sx={{ fontSize: { xs: 20, sm: 27 }, fontWeight: 700, lineHeight: 1.25, color: '#102137' }}>
                                {feedback.tutorNome}
                            </Typography>
                            <Typography sx={{ mt: 0.75, fontSize: { xs: 16, sm: 21 }, color: '#46505d' }}>
                                Tutor(a) da turma
                            </Typography>
                        </Box>
                        <Typography sx={{ flexShrink: 0, fontSize: { xs: 13, sm: 20 }, color: '#46505d', textAlign: 'right' }}>
                            {formatarDataSessao(feedback.sessao.dataPlanejada)}
                        </Typography>
                    </Stack>
                    <Box sx={{ height: 2, my: 3, backgroundColor: '#eef1f4' }} />
                    <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap">
                        <Box sx={{ px: 1.75, py: 0.8, borderRadius: 2, backgroundColor: '#f0f3f7', color: '#44536a', fontSize: { xs: 12, sm: 17 }, fontWeight: 700 }}>
                            SESSÃO {feedback.numero} - {feedback.problema.toUpperCase()}
                        </Box>
                        <Box sx={{ px: 1.75, py: 0.8, borderRadius: 2, backgroundColor: '#edf7ff', color: '#006bb4', fontSize: { xs: 12, sm: 17 }, fontWeight: 700 }}>
                            PRIVADO
                        </Box>
                    </Stack>
                    <Typography sx={{ mt: 3, fontSize: { xs: 17, sm: 24 }, lineHeight: 1.6, color: '#404b57', whiteSpace: 'pre-wrap' }}>
                        {feedback.texto?.trim() || 'Nenhum feedback individual foi registrado até o momento.'}
                    </Typography>
                    <Stack direction="row" justifyContent="flex-end" sx={{ mt: 2 }}>
                        <Button onClick={onClose}>Fechar</Button>
                    </Stack>
                </Box>
            )}
        </Dialog>
    );
}
