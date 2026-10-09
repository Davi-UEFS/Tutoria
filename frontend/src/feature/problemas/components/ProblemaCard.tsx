import React from 'react';
import { useEffect } from 'react';
import { Box, Stack, Typography, IconButton, Divider } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import TextButton from '../../../shared/components/TextButton';

export interface ProblemaCardData {
    id: string;
    nome: string;
    data_inicio: string;
    data_fim: string;
}

export interface ProblemaCardProps {
    data: ProblemaCardData;
    onDelete?: (id: string) => void; // Callback para exclusão do problema
    onDetails?: (id: string) => void; // Callback para visualização dos detalhes do problema
}

export const ProblemaCard: React.FC<ProblemaCardProps> = ({ data, onDelete, onDetails }) => {

    const [canDelete, setCanDelete] = React.useState<boolean>(false);

    useEffect(() => {
        /*
        if (data.num_sessoes === 0) {
            setCanDelete(true);
        } else {
            setCanDelete(false);
        }
            */
        setCanDelete(true);
    }, [])
    

    return (
        <Box
            sx={{
                variant: "outlined",
                backgroundColor: "#F2F2F2",
                borderRadius: '25px',
                width: "100%",
                maxWidth: "360px",
                padding: "10px 15px",
            }}
        >
            <Stack direction="column" sx={{ width: "100%", gap: "5px" }}>

                <Stack
                    direction="row"
                    sx={{ justifyContent: "space-between", alignItems: "center", width: "100%" }}
                >
                    <Typography
                        sx={{ wordBreak: "break-word", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "black" }}
                    >
                        {data.nome}
                    </Typography>

                    <IconButton
                        id="delete-problem-button"
                        onClick={() => { onDelete?.(data.id); }}
                        sx={{ color: "secondary.dark", display: canDelete ? "block" : "none" }}
                        disabled={!canDelete}
                    >
                        <DeleteIcon />
                    </IconButton>
                </Stack>


                <Stack
                    direction="row"
                    sx={{ justifyContent: "space-around", alignItems: "center", width: "100%", mt: "-10px" }}
                >

                    <Stack direction="column" sx={{ alignItems: "center" }}>
                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 12, color: "text.secondary" }}
                        >
                            Data início:
                        </Typography>

                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 16, color: "text.secondary" }}
                        >
                            {data.data_inicio}
                        </Typography>
                    </Stack>

                    <Stack direction="column" sx={{ alignItems: "center" }}>
                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 12, color: "text.secondary" }}
                        >
                            Data fim:
                        </Typography>

                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 16, color: "text.secondary" }}
                        >
                            {data.data_fim}
                        </Typography>
                    </Stack>
                </Stack>


                <Divider sx={{ mt: 1, mb: 1, borderColor: "#ffffff" }} />


                {/* TODO: Sessões
                <Stack
                    direction="row"
                    sx={{ justifyContent: "space-between", alignItems: "center", width: "100%" }}
                >
                    <Stack direction="row" sx={{ justifyContent: "left", alignItems: "center" }}>
                        <AccessTimeIcon sx={{ color: "text.secondary" }} />

                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 14, color: "black", padding: "0 5px" }}
                        >
                            {data.num_sessoes} sessões realizadas
                        </Typography>
                    </Stack>

                    <Box sx={{ backgroundColor: "#ffd7b8", borderRadius: "5px", padding: "2px 5px" }}>
                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "secondary.dark" }}
                        >
                            {String(data.nota_media).padStart(2, '0')}/10
                        </Typography>
                    </Box>
                </Stack>
                */}


                <Stack
                    direction="row"
                    sx={{ justifyContent: "right", alignItems: "center", width: "100%" }}
                >
                    <TextButton
                        text="Ver detalhes"
                        onClick={() => onDetails && onDetails(data.id)}
                    />
                </Stack>
            </Stack>
        </Box>
    );
}