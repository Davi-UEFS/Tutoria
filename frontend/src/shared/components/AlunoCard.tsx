
import { useState } from 'react';
import {
    Alert,
    Avatar,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    IconButton,
    Menu,
    MenuItem,
    Stack,
    Typography,
} from '@mui/material';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import type { AlunoTurmaResponse } from '../services/inscricaoService';

interface AlunoCardProps {
    aluno: AlunoTurmaResponse;

    carregandoResumo?: boolean;
    erroResumo?: string;

    contarPapeisDoAluno?: ((aluno: AlunoTurmaResponse) => string[]) | null;
    taxaFrequencia?: ((aluno: AlunoTurmaResponse) => number | null) | null;

    abrirDetalhes?: ((aluno: AlunoTurmaResponse) => void) | null;
    removerAluno?: ((aluno: AlunoTurmaResponse) => void) | null;

    mostraMatricula?: boolean;
    acoesDesabilitadas?: boolean;
}

export default function AlunoCard({
    aluno,
    carregandoResumo = false,
    erroResumo = '',
    contarPapeisDoAluno = null,
    taxaFrequencia = null,
    abrirDetalhes = null,
    removerAluno = null,
    mostraMatricula = false,
    acoesDesabilitadas = false,
}: AlunoCardProps) {
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

    const papeis = contarPapeisDoAluno ? contarPapeisDoAluno(aluno) : null;
    const frequencia = taxaFrequencia ? taxaFrequencia(aluno) : null;
    const saiuDaTurma = aluno.inscricaoAtiva === false;

    const fecharMenu = () => {
        setMenuAnchor(null);
    };

    const handleRemover = () => {
        fecharMenu();
        if (acoesDesabilitadas) return;
        removerAluno?.(aluno);
    };

    return (
        <Card
            variant="outlined"
            sx={{
                borderRadius: 3,
                width: '100%',
                ...(saiuDaTurma && {
                    borderColor: 'error.light',
                    bgcolor: 'var(--tutoria-fundo-erro, #FFF5F5)',
                }),
            }}
        >
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Avatar
                        src={aluno.fotoPerfilUrl ?? undefined}
                        alt={aluno.nome}
                        sx={{ width: 48, height: 48 }}
                    >
                        {aluno.nome.charAt(0)}
                    </Avatar>

                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography fontWeight={700} noWrap>
                            {aluno.nome}
                        </Typography>

                        <Typography variant="caption" color="text.secondary">
                            {mostraMatricula && (aluno.matricula || 'Matrícula não informada')}
                        </Typography>
                    </Box>

                    {saiuDaTurma && <Chip label="Saiu" size="small" variant="outlined" color="error" />}

                    {removerAluno && !saiuDaTurma && (
                        <>
                            <IconButton
                                aria-label={`Opções de ${aluno.nome}`}
                                onClick={(event) => setMenuAnchor(event.currentTarget)}
                                disabled={acoesDesabilitadas}
                            >
                                <MoreVertRoundedIcon />
                            </IconButton>

                            <Menu
                                anchorEl={menuAnchor}
                                open={Boolean(menuAnchor)}
                                onClose={fecharMenu}
                            >
                                <MenuItem
                                    onClick={handleRemover}
                                    disabled={acoesDesabilitadas}
                                    sx={{ color: 'error.main' }}
                                >
                                    Remover da turma
                                </MenuItem>
                            </Menu>
                        </>
                    )}
                </Stack>

                {papeis !== null && (<>
                    {carregandoResumo ? (
                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            sx={{ mt: 1.5 }}
                        >
                            <CircularProgress size={16} />
                            <Typography variant="caption" color="text.secondary">
                                Carregando frequência e funções...
                            </Typography>
                        </Stack>
                    ) : erroResumo ? (
                        <Alert severity="error" sx={{ mt: 1.5, py: 0 }}>
                            Não foi possível carregar frequência e funções.
                        </Alert>
                    ) : (
                        <Stack
                            direction="row"
                            flexWrap="wrap"
                            gap={0.75}
                            sx={{ mt: 1.5 }}
                        >
                            {papeis.length > 0
                                ? papeis.map((papel) => (
                                    <Chip
                                        key={papel}
                                        size="small"
                                        color="info"
                                        variant="outlined"
                                        label={papel}
                                    />
                                ))
                                : (
                                    <Chip
                                        size="small"
                                        variant="outlined"
                                        label="Funções: —"
                                    />
                                )}
                        </Stack>
                    )}
                </>)}

                <Box
                    sx={{
                        mt: 1.5,
                        pt: 1.25,
                        borderTop: '1px solid',
                        borderColor: 'divider',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1,
                    }}
                >
                    {taxaFrequencia && (<Typography variant="body2" fontWeight={700}>
                        Presença:{' '}
                        {frequencia == null ? (
                            '—'
                        ) : (
                            <Box
                                component="span"
                                sx={{
                                    color: frequencia >= 75
                                        ? 'success.main'
                                        : 'error.main',
                                }}
                            >
                                {frequencia}%
                            </Box>
                        )}
                    </Typography>)}

                    {abrirDetalhes && (
                        <Button
                            size="small"
                            onClick={() => abrirDetalhes(aluno)}
                            sx={{ textTransform: 'none', fontWeight: 700 }}
                        >
                            Detalhes&nbsp;›
                        </Button>
                    )}
                </Box>
            </CardContent>
        </Card>
    );
}
