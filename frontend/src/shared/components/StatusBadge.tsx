import { Box, Typography } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';

export interface StatusBadgeProps {
    status: 'definida' | 'nao-definida' | 'ativo' | 'inativo' | 'finalizado' | boolean;
    label?: string;
    sx?: SxProps<Theme>;
}

export default function StatusBadge({ status, label, sx }: StatusBadgeProps) {
    const isPositivo = status === true || status === 'definida' || status === 'ativo';
    const textoPadrao = isPositivo ? 'Definida' : 'Não definida';
    const textoFinal = label || textoPadrao;

    return (
        <Box
            sx={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '80px',
                px: 1.5,
                height: '28px',
                borderRadius: '20px',
                backgroundColor: isPositivo ? 'var(--tutoria-fundo-sucesso, #DCFCE7)' : 'var(--tutoria-fundo-erro, #FEE2E2)',
                boxSizing: 'border-box',
                ...sx,
            }}
        >
            <Typography
                sx={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: isPositivo ? 'var(--tutoria-texto-sucesso, #15803D)' : 'var(--tutoria-texto-erro, #B91C1C)',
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