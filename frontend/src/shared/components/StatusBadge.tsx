import { Box, Typography } from '@mui/material';

export interface StatusBadgeProps {
    status: 'definida' | 'nao-definida' | 'ativo' | 'inativo' | boolean;
    label?: string;
}

export default function StatusBadge({ status, label }: StatusBadgeProps) {
    const isPositivo = status === true || status === 'definida' || status === 'ativo';
    const textoPadrao = isPositivo ? 'Definida' : 'Não definida';
    const textoFinal = label || textoPadrao;

    return (
        <Box
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '110px',
                height: '32px',
                borderRadius: '20px',
                backgroundColor: isPositivo ? '#DCFCE7' : '#FEE2E2',
                boxSizing: 'border-box'
            }}
        >
            <Typography
                sx={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: isPositivo ? '#15803D' : '#B91C1C',
                    lineHeight: 1,
                    letterSpacing: '0.2px',
                    textAlign: 'center'
                }}
            >
                {textoFinal}
            </Typography>
        </Box>
    );
}