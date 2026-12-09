import React from 'react';
import { Stack, Typography, Button } from '@mui/material';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';

export interface SessaoHeaderProps {
    titulo: string;
    data: string;
    hora: string;
    onIniciarAvaliacao: () => void;
    desabilitado?: boolean;
}

export const SessaoHeader: React.FC<SessaoHeaderProps> = ({
    titulo,
    data,
    hora,
    onIniciarAvaliacao,
    desabilitado = false
}) => {
    return (
        <Stack
            direction="row"
            sx={{
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 0px',
                gap: '8px',
                width: '100%',
            }}
        >
            {/* Detalhes da Sessão */}
            <Stack sx={{ flexGrow: 1, justifyContent: 'center', alignItems: 'flex-start' }}>
                <Typography
                    sx={{
                        fontFamily: "'Poppins', sans-serif",
                        fontWeight: 700,
                        fontSize: '16px', // Arredondado de 15.8333px
                        lineHeight: '24px',
                        color: 'var(--tutoria-link, #056AB5)',
                    }}
                >
                    {titulo}
                </Typography>
                <Typography
                    sx={{
                        fontFamily: "'Poppins', sans-serif",
                        fontWeight: 400,
                        fontSize: '10px', // Arredondado de 9.5px
                        lineHeight: '14px',
                        color: 'var(--tutoria-texto-secundario, #787878)',
                    }}
                >
                    {data} &middot; {hora}
                </Typography>
            </Stack>

            {/* Botão de Avaliação */}
            <Button
                onClick={onIniciarAvaliacao}
                disabled={desabilitado}
                variant="contained"
                startIcon={<FactCheckOutlinedIcon sx={{ fontSize: '16px !important' }} />}
                sx={{
                    backgroundColor: 'var(--tutoria-botao-secundario, #FC5020)',
                    color: '#FFFFFF',
                    borderRadius: '10px',
                    padding: '5px 12px',
                    textTransform: 'none',
                    boxShadow: 'none',
                    height: '32px',
                    '&:hover': {
                        backgroundColor: 'var(--tutoria-botao-secundario-hover, #E0471C)',
                        boxShadow: 'none',
                    },
                    '&.Mui-disabled': {
                        backgroundColor: 'action.disabledBackground',
                        color: 'text.disabled',
                        boxShadow: 'none',
                    },
                }}
            >
                <Typography
                    sx={{
                        fontFamily: "'Poppins', sans-serif",
                        fontWeight: 600,
                        fontSize: '12px',
                        lineHeight: '13px',
                        color: 'inherit',
                    }}
                >
                    Iniciar avaliação
                </Typography>
            </Button>
        </Stack>
    );
};