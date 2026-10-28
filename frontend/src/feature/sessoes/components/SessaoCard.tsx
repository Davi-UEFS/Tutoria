import React from "react";
import { Box, Button, Stack, Typography } from "@mui/material";
//import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import { SessaoOptionsMenu } from "../../../shared/components/SessaoOptionsMenu";
import { type Sessao } from "../../../shared/services/sessaoService";

interface SessaoCardProps {
    sessao: Sessao;
    titulo: string;
    nomeProblema?: string;
    onEdit?: (sessao: Sessao) => void;
    onDelete?: (sessao: Sessao) => void;
    onDetails?: (sessaoId: string) => void;
    onEvaluate?: (sessaoId: string) => void;
}

export const SessaoCard: React.FC<SessaoCardProps> = ({
    sessao,
    titulo,
    nomeProblema = "Problema", // Valor padrão ou passe via props
    onEdit,
    onDelete,
    onDetails,
    onEvaluate,
}) => {
    const statusLabel: Record<string, string> = {
        PLANEJADA: "Planejada",
        EM_ANDAMENTO: "Em andamento",
        CONCLUIDA: "Concluída",
    };
    const sessaoConcluida = sessao.status === "CONCLUIDA";
    const sessaoEmAndamento = sessao.status === "EM_ANDAMENTO" && (sessao.autoavaliacao || sessao.avaliacaoPares);

    const renderDateBox = (dateString: string) => {
        const date = new Date(dateString);
        const month = date.toLocaleString('pt-BR', { month: 'short', timeZone: 'UTC' }).toUpperCase();
        const day = date.getUTCDate().toString().padStart(2, '0');

        return (
            <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: 44, height: 44, backgroundColor: "#DCE9FF", borderRadius: "12px" }}>
                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "10.4px", lineHeight: "10px", color: "#006194", textTransform: "uppercase" }}>{month}</Typography>
                <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "18.4px", lineHeight: "18px", color: "#006194", mt: 0.5 }}>{day}</Typography>
            </Box>
        );
    };

    return (
        <Box sx={{ width: "100%", backgroundColor: "#F2F2F2", borderRadius: "12px", p: 2, boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.05)", position: "relative" }}>
            
            <Box sx={{ position: "absolute", top: 8, right: 8 }}>
                {onEdit && onDelete && (
                <SessaoOptionsMenu
                    onEdit={() => onEdit(sessao)}
                    onDelete={() => onDelete(sessao)} 
                />
                )}
            </Box>
            
            <Stack direction="row" spacing={2}>
                {renderDateBox(sessao.dataPlanejada)}
                <Stack>
                    <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "16px", color: "#0B1C30" }}>{titulo}</Typography>
                    <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 400, fontSize: "13px", color: "#3F4850" }}>{nomeProblema}</Typography>
                    <Box sx={{ display: "inline-flex", px: 1, py: 0.2, mt: 0.5, backgroundColor: sessaoConcluida ? "#DCE9FF" : "#FFDBCA", borderRadius: "9999px" }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 700, fontSize: "13px", color: sessaoConcluida ? "#006947" : "#341100", letterSpacing: "0.66px", textTransform: "uppercase" }}>
                            {statusLabel[sessao.status] ?? sessao.status}
                        </Typography>
                    </Box>
                </Stack>
            </Stack>

            {sessaoEmAndamento && onEvaluate && (
                <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 1 }}>
                    <Button
                        size="small"
                        variant="contained"
                        sx={{color: "primary.constrastText", backgroundColor: "secondary.main", textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px",
                            "&:hover": {
                                backgroundColor: "secondary.dark",

                            },
                        }}
                        onClick={() => onEvaluate(sessao.id)}
                    >
                        Fazer avaliações
                    </Button>
                </Stack>
            )}

            {sessaoConcluida && onDetails && (
                <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 1 }}>
                    <Button
                        size="small"
                        sx={{ color: "#006194", textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "13px" }}
                        onClick={() => onDetails(sessao.id)}
                    >
                        Ver detalhes
                    </Button>
                </Stack>
            )}
        </Box>
    );
};