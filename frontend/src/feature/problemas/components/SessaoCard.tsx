import { Stack, Typography, Button } from '@mui/material';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';

export interface SessaoCardData {
    id: string;
    data: string;
}

interface SessaoCardProps {
    sessao: SessaoCardData;
    numeroSessao?: number;
    onDetails?: (id: string) => void;
}

const formatarData = (valor: string) => {
    // Evita deslocamento de dia quando a data vem no formato YYYY-MM-DD.
    const data = /^\d{4}-\d{2}-\d{2}$/.test(valor)
        ? new Date(`${valor}T12:00:00`)
        : new Date(valor);

    const mes = new Intl.DateTimeFormat('pt-BR', { month: 'short' })
        .format(data)
        .replace('.', '')
        .toLocaleUpperCase('pt-BR');

    return { mes, dia: data.getDate() };
};

export const SessaoCard: React.FC<SessaoCardProps> = ({ sessao, numeroSessao, onDetails }) => {
    const { mes, dia } = formatarData(sessao.data);

    return (
        <Stack
            sx={{
                width: '100%',
                backgroundColor: '#F2F2F2',
                borderRadius: '12px',
                p: '16px',
                boxSizing: 'border-box',
            }}
            spacing="12px"
        >
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Stack direction="row" spacing="12px" sx={{ alignItems: 'center' }}>
                    <Stack
                        sx={{
                            width: '44px',
                            height: '44px',
                            flexShrink: 0,
                            backgroundColor: '#DCE9FF',
                            borderRadius: '12px',
                            justifyContent: 'center',
                            alignItems: 'center',
                        }}
                    >
                        <Typography sx={{ fontWeight: 700, fontSize: '10.4px', color: '#006194', lineHeight: '10px' }}>
                            {mes}
                        </Typography>
                        <Typography sx={{ fontWeight: 700, fontSize: '18.4px', color: '#006194', lineHeight: '18px', mt: '2px' }}>
                            {dia}
                        </Typography>
                    </Stack>

                    <Typography sx={{ fontWeight: 600, fontSize: '16px', color: '#0B1C30', lineHeight: '24px' }}>
                        Sessão {numeroSessao}
                    </Typography>
                </Stack>
            </Stack>

            <Stack direction="row" sx={{ width: '100%', justifyContent: 'flex-end' }}>
                <Button
                    onClick={() => onDetails?.(sessao.id)}
                    endIcon={<ArrowForwardIosIcon sx={{ fontSize: '10px', color: '#006194' }} />}
                    sx={{
                        p: 0,
                        textTransform: 'none',
                        fontWeight: 600,
                        fontSize: '13px',
                        color: '#006194',
                        '&:hover': { backgroundColor: 'transparent' },
                    }}
                >
                    Detalhe
                </Button>
            </Stack>
        </Stack>
    );
};
