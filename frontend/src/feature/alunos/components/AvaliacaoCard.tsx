import {
    Box,
    Typography,
    Slider,
    Avatar,
    Stack,
    //Alert,
    //IconButton,
} from '@mui/material';
import { buscarTurma } from '../../turmas/services/salaGeralService';
import { turmaService } from '../../sessoes/services/turmaService';
import '../../turmas/pages/SalaGeralPage.css'; // Estilo das Abas

interface Aluno {
    id: string;
    nome: string;
    fotoPerfilUrl: string;
}

interface CardAvaliacaoProps {
    usuario: Aluno;
    onNotaChange: (event: Event, value: number | number[]) => void;
}

export function AvaliacaoCard({ usuario, onNotaChange }: CardAvaliacaoProps) {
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
            {/* Cabecalho do Card */}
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
                <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
                    {/* Avatar com Badge "Eu" */}
                    <Box sx={{ position: 'relative', width: 48, height: 48 }}>
                        <Avatar
                            src={usuario.fotoPerfilUrl}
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

                    {/* Nome e Função */}
                    <Box sx={{ ml: 1.5 }}>
                        <Typography
                            sx={{
                                fontFamily: "'Inter', sans-serif",
                                fontWeight: 700,
                                fontSize: '14px',
                                lineHeight: '18px',
                                color: '#0F172A',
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
                            {usuario.funcao}
                        </Typography>
                    </Box>
                </Box>

                {/* Placar / Nota */}
                <Box sx={{ textAlign: 'right' }}>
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
                        sx={{
                            fontFamily: "'Inter', sans-serif",
                            fontWeight: 800,
                            fontSize: '16px',
                            lineHeight: '24px',
                            color: '#0066B3',
                            display: 'inline-block',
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

            {/* Controle de Slider (0 a 10) */}
            <Box sx={{ pt: 1, px: 0.5 }}>
                <Slider
                    value={usuario.nota}
                    min={0}
                    max={10}
                    step={1}
                    onChange={onNotaChange}
                    sx={{
                        color: '#0066B3',
                        height: 8,
                        '& .MuiSlider-track': {
                            border: 'none',
                        },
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
                {/* Rótulos dos Números de 0 a 10 */}
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mt: -0.5,
                    }}
                >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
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
        </Box>
    );
}