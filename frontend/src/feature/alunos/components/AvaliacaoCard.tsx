import {
    Avatar,
    Box,
    Slider,
    TextField,
    Typography,
} from '@mui/material';
import type { SliderProps } from '@mui/material/Slider';

export interface AvaliacaoCardUsuario {
    id: string;
    nome: string;
    fotoPerfilUrl?: string | null;
    funcao?: string;
    isSelf?: boolean;
    nota: number;
    justificativa: string;
}

interface AvaliacaoCardProps {
    usuario: AvaliacaoCardUsuario;
    onNotaChange: NonNullable<SliderProps['onChange']>;
    onJustificativaChange: (value: string) => void;
}

export function AvaliacaoCard({
    usuario,
    onNotaChange,
    onJustificativaChange,
}: AvaliacaoCardProps) {
    return (
        <Box
            sx={{
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                padding: '16px',
                gap: '14px',
                width: '100%',
                backgroundColor: '#FFFFFF',
                border: '1px solid rgba(241, 245, 249, 0.8)',
                borderRadius: '16px',
                boxShadow:
                    '0px 8px 24px -4px rgba(16, 24, 40, 0.06), 0px 2px 6px -2px rgba(16, 24, 40, 0.04)',
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid #F1F5F9',
                    pb: '12px',
                }}
            >
                <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', minWidth: 0 }}>
                    <Box sx={{ position: 'relative', width: 48, height: 48, flexShrink: 0 }}>
                        <Avatar
                            src={usuario.fotoPerfilUrl || undefined}
                            alt={usuario.nome}
                            sx={{
                                width: 48,
                                height: 48,
                                border: '2px solid rgba(0, 102, 179, 0.3)',
                            }}
                        />
                        {usuario.isSelf && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    right: -4,
                                    bottom: -4,
                                    backgroundColor: '#0066B3',
                                    border: '0.65px solid #FFFFFF',
                                    borderRadius: '9999px',
                                    padding: '2px 4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Typography
                                    sx={{
                                        fontFamily: "'Poppins', sans-serif",
                                        fontWeight: 600,
                                        fontSize: '6.4px',
                                        color: '#FFFFFF',
                                        lineHeight: 1,
                                    }}
                                >
                                    Eu
                                </Typography>
                            </Box>
                        )}
                    </Box>

                    <Box sx={{ ml: 1.5, minWidth: 0 }}>
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 700,
                                fontSize: '14px',
                                lineHeight: '18px',
                                color: '#0F172A',
                                overflowWrap: 'anywhere',
                            }}
                        >
                            {usuario.nome}
                        </Typography>
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 500,
                                fontSize: '11px',
                                lineHeight: '16px',
                                color: '#64748B',
                            }}
                        >
                            {usuario.funcao || (usuario.isSelf ? 'Sua participação' : 'Colega de turma')}
                        </Typography>
                    </Box>
                </Box>

                <Box sx={{ textAlign: 'right', flexShrink: 0, ml: 1 }}>
                    <Typography
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 600,
                            fontSize: '11px',
                            lineHeight: '16px',
                            color: '#94A3B8',
                            letterSpacing: '0.55px',
                            textTransform: 'uppercase',
                        }}
                    >
                        NOTA
                    </Typography>
                    <Typography
                        component="span"
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 800,
                            fontSize: '16px',
                            lineHeight: '24px',
                            color: '#0066B3',
                        }}
                    >
                        {usuario.nota}
                    </Typography>
                    <Typography
                        component="span"
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 400,
                            fontSize: '12px',
                            color: '#94A3B8',
                            ml: 0.5,
                        }}
                    >
                        /10
                    </Typography>
                </Box>
            </Box>

            <Box sx={{ pt: 1, px: 0.5 }}>
                <Slider
                    aria-label={`Nota de ${usuario.nome}`}
                    value={usuario.nota}
                    min={0}
                    max={10}
                    step={1}
                    onChange={onNotaChange}
                    sx={{
                        color: '#0066B3',
                        height: 8,
                        '& .MuiSlider-track': { border: 'none' },
                        '& .MuiSlider-rail': {
                            backgroundColor: '#E2E8F0',
                            opacity: 1,
                        },
                        '& .MuiSlider-thumb': {
                            height: 24,
                            width: 24,
                            backgroundColor: '#FFFFFF',
                            border: '3px solid #0066B3',
                            boxShadow: '0px 2px 6px rgba(0, 102, 179, 0.35)',
                            '&:focus, &:hover, &.Mui-active, &.Mui-focusVisible': {
                                boxShadow: '0px 2px 8px rgba(0, 102, 179, 0.5)',
                            },
                        },
                    }}
                />
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mt: -0.5,
                    }}
                >
                    {Array.from({ length: 11 }, (_, num) => (
                        <Typography
                            key={num}
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 600,
                                fontSize: '11px',
                                color: usuario.nota === num ? '#0066B3' : '#94A3B8',
                            }}
                        >
                            {num}
                        </Typography>
                    ))}
                </Box>
            </Box>

            <TextField
                label="Justificativa (opcional)"
                value={usuario.justificativa}
                onChange={(event) => onJustificativaChange(event.target.value)}
                multiline
                minRows={2}
                maxRows={4}
                fullWidth
                inputProps={{ maxLength: 2000 }}
                helperText={`${usuario.justificativa.length}/2000 caracteres`}
                size="small"
            />
        </Box>
    );
}
