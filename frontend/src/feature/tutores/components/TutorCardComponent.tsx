import { useState } from 'react';
import {
    Avatar, Box, Button, Card, CardContent,
    Dialog, DialogActions, DialogContent, DialogTitle,
    Divider, Stack, TextField, Typography,
} from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
    editarTutor,
    type Tutor,
} from '../../../shared/services/tutorService';

interface TutorCardComponentProps {
    tutor: Tutor;
    onDelete: (tutor: Tutor) => void;
    onUpdated: (tutor: Tutor) => void;
}

function getInitials(nome: string): string {
    const palavras = nome.trim().split(/\s+/);
    if (!palavras[0]) return '';
    if (palavras.length === 1) {
        return palavras[0].slice(0, 2).toUpperCase();
    }
    return (
        palavras[0][0] + palavras[palavras.length - 1][0]
    ).toUpperCase();
}

export default function TutorCardComponent({
    tutor, onDelete, onUpdated,
}: TutorCardComponentProps) {
    const [editando, setEditando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const [dados, setDados] = useState({
        nome: tutor.nome,
        email: tutor.email,
        matricula: tutor.matricula,
    });

    function abrirEdicao() {
        setDados({
            nome: tutor.nome,
            email: tutor.email,
            matricula: tutor.matricula,
        });
        setErro('');
        setEditando(true);
    }

    async function salvar() {
        if (
            !dados.nome.trim() ||
            !dados.email.trim() ||
            !dados.matricula.trim()
        ) {
            setErro('Preencha e-mail e matrícula.');
            return;
        }

        setSalvando(true);
        setErro('');

        try {
            const atualizados = {
                nome: dados.nome.trim(),
                email: dados.email.trim(),
                matricula: dados.matricula.trim(),
            };
            await editarTutor(tutor.id, atualizados);
            onUpdated({ ...tutor, ...atualizados });
            setEditando(false);
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : 'Não foi possível atualizar o professor.',
            );
        } finally {
            setSalvando(false);
        }
    }

    return (
        <>
            <Card
                variant="outlined"
                sx={{
                    borderRadius: '18px',
                    borderColor: 'var(--tutoria-borda, #CBD5E1)',
                    bgcolor: 'var(--tutoria-painel, #FFFFFF)',
                    boxShadow: 'none',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <CardContent
                    sx={{
                        p: 2,
                        '&:last-child': { pb: 1.5 },
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                    }}
                >
                    <Stack
                        direction="row"
                        spacing={2}
                        alignItems="stretch"
                        sx={{ pb: 1.5 }}
                    >
                        <Avatar
                            src={tutor.fotoPerfilUrl}
                            alt={tutor.nome}
                            sx={{
                                width: 56,
                                height: 56,
                                bgcolor: 'var(--tutoria-fundo-sucesso, #BBDDC0)',
                                color: 'var(--tutoria-texto-sucesso, #086530)',
                                fontWeight: 800,
                                fontSize: 22,
                            }}
                        >
                            {getInitials(tutor.nome)}
                        </Avatar>

                        <Box sx={{ minWidth: 0 }}>
                            <Typography
                                sx={{
                                    color: 'var(--tutoria-link, #005FCC)',
                                    fontWeight: 800,
                                    fontSize: 18,
                                    overflowWrap: 'anywhere',
                                }}
                            >
                                {tutor.nome}
                            </Typography>
                            <Typography
                                sx={{
                                    color: 'var(--tutoria-texto-secundario, #526175)',
                                    fontSize: 18,
                                    overflowWrap: 'anywhere',
                                }}
                            >
                                {tutor.email}
                            </Typography>
                        </Box>
                    </Stack>

                    <Divider
                        sx={{
                            mt: 'auto',
                            mb: 1.5,
                            borderColor: 'var(--tutoria-borda, #CBD5E1)',
                        }}
                    />

                    <Stack
                        direction="row"
                        useFlexGap
                        spacing={1.5}
                        sx={{
                            justifyContent: 'flex-end',
                            flexWrap: 'wrap',
                            '& .MuiButton-root': {
                                borderRadius: '8px',
                                textTransform: 'none',
                                fontSize: 14,
                                px: 1.5,
                                py: 0.5,
                            },
                        }}
                    >
                        <Button
                            variant="outlined"
                            startIcon={<EditOutlinedIcon />}
                            onClick={abrirEdicao}
                            sx={{ color: 'var(--tutoria-link, #005FCC)', borderColor: 'var(--tutoria-link, #005FCC)' }}
                        >
                            Editar
                        </Button>
                        <Button
                            variant="outlined"
                            startIcon={<DeleteOutlineIcon />}
                            aria-label={`Excluir ${tutor.nome}`}
                            onClick={() => onDelete(tutor)}
                            sx={{ color: 'var(--tutoria-texto-erro, #E00016)', borderColor: 'var(--tutoria-texto-erro, #E00016)' }}
                        >
                            Excluir
                        </Button>
                    </Stack>
                </CardContent>
            </Card>

            <Dialog
                open={editando}
                onClose={() => {
                    if (!salvando) setEditando(false);
                }}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Editar professor</DialogTitle>
                <DialogContent>
                    <Stack
                        spacing={2}
                        sx={{
                            flex: 1,
                            overflowWrap: 'anywhere',
                            mt: 1,
                        }}
                    >
                        <TextField

                            label="E-mail"
                            type="email"
                            value={dados.email}
                            disabled={salvando}
                            onChange={(e) =>
                                setDados({ ...dados, email: e.target.value })
                            }
                            fullWidth
                        />
                        <TextField
                            label="Matrícula"
                            value={dados.matricula}
                            disabled={salvando}
                            onChange={(e) =>
                                setDados({ ...dados, matricula: e.target.value })
                            }
                            fullWidth
                        />

                        {erro && (
                            <Typography color="error" variant="body2">
                                {erro}
                            </Typography>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button
                        disabled={salvando}
                        onClick={() => setEditando(false)}
                    >
                        Cancelar
                    </Button>
                    <Button
                        variant="contained"
                        disabled={salvando}
                        onClick={salvar}
                    >
                        {salvando ? 'Salvando...' : 'Salvar'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}