import React from 'react';
import { Box, Button, Divider, Stack, Typography } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { SessaoOptionsMenu } from '../../../shared/components/SessaoOptionsMenu';
import { formatarDataPlanejada } from '../../../shared/utils/dataHora';
import type { Problema } from '../../../shared/services/problemasService';

export interface ProblemaCardProps {
    problema: Problema;
    sessoesConcluidas?: number;
    sessoesTotais?: number;
    onDelete?: (id: string) => void;
    onDetails?: (id: string) => void;
    onEdit?: (id: string) => void;
    acoesDesabilitadas?: boolean;
}

const FONTE = "'Poppins', sans-serif";
const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

export const ProblemaCard: React.FC<ProblemaCardProps> = ({
    problema,
    sessoesConcluidas = 0,
    sessoesTotais = 0,
    onDelete,
    onDetails,
    onEdit,
    acoesDesabilitadas = false,
}) => {
    const dataInicio = problema.dataInicio.slice(0, 10);
    const mesInicio = Number(dataInicio.slice(5, 7)) - 1;
    const diaInicio = dataInicio.slice(8, 10);
    const temMenu = Boolean(onEdit || onDelete);

    return (
        <Box
            sx={{
                width: '100%',
                minHeight: 132,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                p: 2,
                backgroundColor: 'var(--tutoria-superficie-sutil, #F2F2F2)',
                borderRadius: '12px',
                boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
            }}
        >
            {temMenu && (
                <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                    <SessaoOptionsMenu
                        onEdit={onEdit ? () => onEdit(problema.id) : undefined}
                        onDelete={onDelete ? () => onDelete(problema.id) : undefined}
                        editLabel="Editar problema"
                        deleteLabel="Excluir problema"
                        disabled={acoesDesabilitadas}
                    />
                </Box>
            )}

            <Stack direction="row" spacing={2} sx={{ mb: 1.5 }}>
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        width: 44,
                        height: 44,
                        flexShrink: 0,
                        backgroundColor: 'var(--tutoria-fundo-info, #DCE9FF)',
                        borderRadius: '12px',
                    }}
                >
                    <Typography
                        sx={{
                            fontFamily: FONTE,
                            fontWeight: 700,
                            fontSize: '10px',
                            lineHeight: '10px',
                            color: 'var(--tutoria-link, #006194)',
                        }}
                    >
                        {MESES[mesInicio] ?? ''}
                    </Typography>
                    <Typography
                        sx={{
                            fontFamily: FONTE,
                            fontWeight: 700,
                            fontSize: '18px',
                            lineHeight: '18px',
                            color: 'var(--tutoria-link, #006194)',
                            mt: 0.5,
                        }}
                    >
                        {diaInicio || '--'}
                    </Typography>
                </Box>

                <Box sx={{ flex: 1, minWidth: 0, pr: temMenu ? 4 : 0 }}>
                    <Typography
                        sx={{
                            fontFamily: FONTE,
                            fontWeight: 600,
                            fontSize: '16px',
                            color: 'var(--tutoria-texto, #0B1C30)',
                            overflowWrap: 'anywhere',
                        }}
                    >
                        {problema.titulo}
                    </Typography>
                    <Typography sx={{ fontFamily: FONTE, fontWeight: 400, fontSize: '13px', color: 'var(--tutoria-texto-secundario, #3F4850)' }}>
                        {formatarDataPlanejada(problema.dataInicio)} – {formatarDataPlanejada(problema.dataFim)}
                    </Typography>
                </Box>
            </Stack>

            <Divider sx={{ mt: 'auto', mb: 1, borderColor: 'var(--tutoria-painel, #FFFFFF)' }} />

            <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                useFlexGap
                flexWrap="wrap"
                gap={1}
            >
                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
                    <AccessTimeIcon sx={{ color: 'var(--tutoria-texto-secundario, #3F4850)', fontSize: 18, flexShrink: 0 }} />
                    <Typography
                        sx={{
                            fontFamily: FONTE,
                            fontWeight: 600,
                            fontSize: '13px',
                            color: 'var(--tutoria-texto-secundario, #3F4850)',
                        }}
                    >
                        {sessoesConcluidas}/{sessoesTotais} sessões concluídas
                    </Typography>
                </Stack>

                {onDetails && (
                    <Button
                        size="small"
                        onClick={() => onDetails(problema.id)}
                        sx={{
                            color: 'var(--tutoria-link, #006194)',
                            textTransform: 'none',
                            fontFamily: FONTE,
                            fontWeight: 600,
                            fontSize: '13px',
                            minWidth: 0,
                            px: 0.5,
                        }}
                    >
                        Ver detalhes
                    </Button>
                )}
            </Stack>
        </Box>
    );
};
