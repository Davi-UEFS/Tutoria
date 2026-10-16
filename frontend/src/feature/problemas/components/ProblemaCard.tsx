import React, { useEffect } from 'react';
import { Box, Stack, Typography, IconButton, Divider } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import TextButton from '../../../shared/components/TextButton';
import EditIcon from '@mui/icons-material/Edit';
import type { Problema } from '../services/problemasService';

export interface ProblemaCardProps {
    problema: Problema;
    sessoesConcluidas?: number;
    sessoesTotais?: number;
    onDelete?: (id: string) => void;
    onDetails?: (id: string) => void;
    onEdit?: (id: string) => void;
}

export const ProblemaCard: React.FC<ProblemaCardProps> = ({
    problema,
    sessoesConcluidas = 0,
    sessoesTotais = 0,
    onDelete,
    onDetails,
    onEdit
}) => {

    const [canDelete, setCanDelete] = React.useState<boolean>(false);
    const [canEdit, setCanEdit] = React.useState<boolean>(false);

    useEffect(() => {
        // TODO: Todos os problemas podem ser deletados?
        setCanDelete(true);
        setCanEdit(true);
    }, []);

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

                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                    <Typography sx={{ wordBreak: "break-word", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "black" }}>
                        {problema.titulo}
                    </Typography>

                    {/* Stack horizontal para agrupar os botões de ação */}
                    <Stack direction="row" spacing={0.5}>
                        <IconButton
                            id="edit-problem-button"
                            onClick={() => { onEdit?.(problema.id); }}
                            sx={{ color: "primary.main", display: canEdit ? "block" : "none" }}
                            disabled={!canEdit}
                        >
                            <EditIcon />
                        </IconButton>

                        <IconButton
                            id="delete-problem-button"
                            onClick={() => { onDelete?.(problema.id); }}
                            sx={{ color: "secondary.dark", display: canDelete ? "block" : "none" }}
                            disabled={!canDelete}
                        >
                            <DeleteIcon />
                        </IconButton>
                    </Stack>
                </Stack>

                <Stack direction="row" sx={{ justifyContent: "space-around", alignItems: "center", width: "100%", mt: "-10px" }}>
                    <Stack direction="column" sx={{ alignItems: "center" }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 12, color: "text.secondary" }}>
                            Data início:
                        </Typography>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 16, color: "text.secondary" }}>
                            {problema.dataInicio}
                        </Typography>
                    </Stack>

                    <Stack direction="column" sx={{ alignItems: "center" }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 12, color: "text.secondary" }}>
                            Data fim:
                        </Typography>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 16, color: "text.secondary" }}>
                            {problema.dataFim}
                        </Typography>
                    </Stack>
                </Stack>

                <Divider sx={{ mt: 1, mb: 1, borderColor: "#ffffff" }} />

                {/* Sessões realizadas implementadas */}
                <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                    <Stack direction="row" sx={{ justifyContent: "left", alignItems: "center" }}>
                        <AccessTimeIcon sx={{ color: "text.secondary" }} />
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 14, color: "black", padding: "0 5px" }}>
                            {sessoesConcluidas}/{sessoesTotais} sessões concluídas
                        </Typography>
                    </Stack>

                    {/* Espaço para a futura Nota do Problema, caso precise
                    <Box sx={{ backgroundColor: "#ffd7b8", borderRadius: "5px", padding: "2px 5px" }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "secondary.dark" }}>
                            00/10
                        </Typography>
                    </Box>
                    */}
                </Stack>

                <Stack direction="row" sx={{ justifyContent: "right", alignItems: "center", width: "100%" }}>
                    <TextButton
                        text="Ver detalhes"
                        onClick={() => onDetails && onDetails(problema.id)}
                    />
                </Stack>
            </Stack>
        </Box>
    );
}