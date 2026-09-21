import { Card, CardContent, Typography, Avatar, Stack, Button, Divider } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';

interface TutorCardComponentProps {
    tutor: {
        id: number;
        nome: string;
        email: string;
    };
    onEdit: (id: number) => void;
    onDelete: (id: number) => void;
}

function getInitials(nome: string): string {
    const words = nome.trim().split(/\s+/);
    if (!words[0]) return "";
    if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export default function TutorCardComponent({ tutor, onEdit, onDelete }: TutorCardComponentProps) {
    return (
        <Card variant="outlined" >
            <CardContent>
                <Stack spacing={2}>
                    {/* Linha Superior: Avatar e Informações */}
                    <Stack direction="row" sx={{ alignItems: "center" }} spacing={2}>
                        <Avatar
                            sx={{
                                bgcolor: "success.light",
                                color: "success.dark",
                                fontWeight: "bold"
                            }}
                        >
                            {getInitials(tutor.nome)}
                        </Avatar>

                        <Stack spacing={0.5}>
                            <Typography variant="subtitle1" sx={{ fontWeight: "bold" }}>
                                {tutor.nome}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {tutor.email}
                            </Typography>
                        </Stack>
                    </Stack>

                    {/* Divisória Fina */}
                    <Divider />

                    {/* Linha Inferior: Botões alinhados à direita (Excluir e Editar) */}
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{ justifyContent: "flex-end" }}
                    >
                        <Button
                            size="small"
                            variant="contained"
                            color="error"
                            startIcon={<DeleteIcon />}
                            aria-label={`Excluir ${tutor.nome}`}
                            onClick={() => onDelete(tutor.id)}
                        >
                            Excluir
                        </Button>
                        <Button
                            size="small"
                            variant="contained"
                            color="primary"
                            startIcon={<EditIcon />}
                            aria-label={`Editar ${tutor.nome}`}
                            onClick={() => onEdit(tutor.id)}
                        >
                            Editar
                        </Button>
                    </Stack>
                </Stack>
            </CardContent>
        </Card>
    );
}