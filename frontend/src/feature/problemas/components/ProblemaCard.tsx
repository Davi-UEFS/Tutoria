import React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Stack, Typography, IconButton, Divider } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import TextButton from '../../../shared/components/TextButton';

export interface ProblemaCardData {
    id: string;
    nome: string;
    data_inicio: string;
    data_fim: string;
    num_sessoes: number;
    nota_media: number;
}

export interface ProblemaCardProps {
    data: ProblemaCardData;
    onDelete?: (id: string) => void; // Callback para exclusão do problema
}

export const ProblemaCard: React.FC<ProblemaCardProps> = ({ data, onDelete }) => {
    const navigate = useNavigate();

    const [canDelete, setCanDelete] = React.useState<boolean>(false);

    useEffect(() => {
        if (data.num_sessoes === 0) {
            setCanDelete(true);
        } else {
            setCanDelete(false);
        }
    }, [])

    return (
        <Box
            sx={{
                variant: "outlined",
                backgroundColor: "#F2F2F2",
                boxShadow: '0 6px 14px rgba(0, 0, 0, 0.18)',
                borderRadius: '10px',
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
                        sx={{ color: "#DC2626", display: canDelete ? "block" : "none" }}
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


                <Divider sx={{ mt: 1, mb: 1, color: "text.secondary" }} />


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


                <Stack
                    direction="row"
                    sx={{ justifyContent: "right", alignItems: "center", width: "100%" }}
                >
                    <TextButton
                        text="Ver detalhes"
                        onClick={() => { }} // TODO: Implement view details functionality
                    />
                </Stack>
            </Stack>
        </Box>
    );
}