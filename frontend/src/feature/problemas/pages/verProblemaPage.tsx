import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Box,
    Typography,
    Stack,
    IconButton,
    Button,
    CircularProgress
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import Header from "../../../shared/components/AppScreenHeader";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlined";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import { type Problema } from "../services/problemasService";

// --- Interfaces ---
export interface SessaoAtrelada {
    id: string;
    dia: string;
    mes: string;
    titulo: string;
    concluida: boolean;
    nomeProblema: string;
}

// --- Simulated Service ---
const mockProblemaData: Problema = {
    id: "1",
    nome: "Problema 01: Sistema de Venda de Ingressos",
    data_inicio: "01/01/2001",
    data_fim: "31/12/2001",
    nota_media: 8.7,
    num_sessoes: 3,
};

const sessoes = [
    { id: "s1", dia: "04", mes: "OUT", titulo: "Sessão 01", concluida: true, nomeProblema: "Problema 1" },
    { id: "s2", dia: "11", mes: "OUT", titulo: "Sessão 02", concluida: true, nomeProblema: "Problema 1" },
    { id: "s3", dia: "18", mes: "OUT", titulo: "Sessão 03", concluida: true, nomeProblema: "Problema 1" },
]

const simularBuscaProblema = async (id: string): Promise<Problema> => {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ ...mockProblemaData, id }), 800);
    });
};

// --- Main Component ---
export const VerProblemaPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [problema, setProblema] = useState<Problema | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        if (id) {
            simularBuscaProblema(id).then((data) => {
                setProblema(data);
                setLoading(false);
            });
        }
    }, [id]);

    if (loading) {
        return (
            <Box sx={{ minHeight: "100vh", backgroundColor: "#FFFFFF", display: "flex", justifyContent: "center", alignItems: "center" }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!problema) {
        return <Typography>Problema não encontrado.</Typography>;
    }

    // Logic to enable feedback
    // In Figma, text says "Não é possível..." even with 3/3 sessions, but we'll implement the logic properly
    const canFeedback = false; // Forced to false to match Figma's visual state with the error text. Change to (problema.sessoesConcluidas === problema.totalSessoes) for real logic.

    return (
        <Box sx={{ minHeight: "100vh", backgroundColor: "#FFFFFF", fontFamily: "'Poppins', sans-serif" }}>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "1rem 1.25rem",
                    borderBottom: "1px solid #f0f0f0"
                }}
            >
                <VerticalLogo height={28} width={130} />
                <IconButton edge="end">
                    <MenuIcon sx={{ color: "#004d80" }} />
                </IconButton>
            </Box>

            <Stack sx={{ maxWidth: "450px", width: "100%", boxSizing: "border-box", margin: "0 auto", padding: "1rem", alignItems: "stretch" }}>
                <Header title="Problema" onBack={() => navigate(-1)} />

                {/* Info Block */}
                <Stack
                    sx={{
                        width: "100%",
                        backgroundColor: "#FFFFFF",
                        borderRadius: "10px",
                        p: "9px 15px",
                        boxSizing: "border-box",
                        mb: 2
                    }}
                    spacing={"10px"}
                >
                    {/* Calendar Row */}
                    <Stack direction="row" sx={{ justifyContent: "flex-end", alignItems: "center" }} spacing={"5px"}>
                        <CalendarMonthIcon sx={{ fontSize: "16px", color: "#1E1E1E" }} />
                        <Typography sx={{ fontSize: "10px", color: "#000000" }}>
                            {problema.data_inicio} a {problema.data_fim}
                        </Typography>
                    </Stack>

                    {/* Title */}
                    <Typography sx={{ fontWeight: 700, fontSize: "15px", lineHeight: "22px", color: "#000000", textAlign: "center" }}>
                        {problema.nome}
                    </Typography>

                    {/* TODO: Métricas
                    <Stack direction="row" sx={{ width: "100%", pt: "5px", justifyContent: "space-between", alignItems: "flex-start" }}>

                        <Stack
                            sx={{
                                width: "28%",
                                height: "53px",
                                backgroundColor: "rgba(255, 251, 235, 0.7)",
                                border: "1px solid rgba(253, 230, 138, 0.6)",
                                borderRadius: "12px",
                                boxSizing: "border-box",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'baseline' }}>
                                <Typography sx={{ fontWeight: 800, fontSize: "16px", color: "#78350F", lineHeight: "16px" }}>
                                    {problema.nota_media}
                                </Typography>
                                <Typography sx={{ fontWeight: 400, fontSize: "12px", color: "#B45309", lineHeight: "16px", ml: "2px" }}>
                                    /10
                                </Typography>
                            </Box>
                            <Typography sx={{ fontWeight: 500, fontSize: "10px", color: "#D97706", mt: "2px" }}>
                                Média final
                            </Typography>
                        </Stack>

                        <Stack
                            sx={{
                                width: "36%",
                                height: "51px",
                                backgroundColor: "rgba(239, 246, 255, 0.7)",
                                border: "1px solid rgba(191, 219, 254, 0.6)",
                                borderRadius: "12px",
                                boxSizing: "border-box",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                        >
                            <Typography sx={{ fontWeight: 800, fontSize: "16px", color: "#1E3A8A", lineHeight: "16px" }}>
                                100%
                            </Typography>
                            <Typography sx={{ fontWeight: 500, fontSize: "10px", color: "#2563EB", mt: "2px" }}>
                                Presença Média
                            </Typography>
                        </Stack>

                        <Stack
                            sx={{
                                width: "28%",
                                height: "51px",
                                backgroundColor: "rgba(236, 253, 245, 0.7)",
                                border: "1px solid rgba(167, 243, 208, 0.6)",
                                borderRadius: "12px",
                                boxSizing: "border-box",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                        >
                            <Typography sx={{ fontWeight: 800, fontSize: "16px", color: "#064E3B", lineHeight: "16px" }}>
                                {String(problema.num_sessoes).padStart(2, '0')}
                            </Typography>
                            <Typography sx={{ fontWeight: 500, fontSize: "10px", color: "#059669", mt: "2px" }}>
                                Sessões
                            </Typography>
                        </Stack>
                    </Stack>
                    */}
                </Stack>

                {/* Feedback Section */}
                <Stack
                    sx={{
                        width: "100%",
                        backgroundColor: "#FFFFFF",
                        borderRadius: "10px",
                        p: "10px 15px",
                        boxSizing: "border-box",
                        mb: 3
                    }}
                    spacing={"10px"}
                >
                    <Stack direction="row" spacing={"10px"} sx={{ alignItems: "center" }}>
                        <ChatBubbleOutlineIcon sx={{ fontSize: "20px", color: "#primary.main" }} />
                        <Typography sx={{ fontWeight: 700, fontSize: "15px", color: "#000000" }}>
                            Feedback Coletivo
                        </Typography>
                    </Stack>

                    {!canFeedback ? (
                        <Box sx={{ width: "100%", display: "flex", justifyContent: "center" }}>
                            <Typography sx={{ fontStyle: "italic", fontWeight: 500, fontSize: "11px", color: "#000000", lineHeight: "15px", maxWidth: "290px" }}>
                                Não é possível realizar o feedback. Conclua todas as sessões primeiro.
                            </Typography>
                        </Box>
                    ) : (
                        <Button
                            variant="outlined"
                            sx={{
                                width: "100%",
                                height: "36px",
                                borderRadius: "15px",
                                border: "1px dashed #818181",
                                color: "#818181",
                                textTransform: "none",
                                fontWeight: 500,
                                fontSize: "14px"
                            }}
                        >
                            Realizar feedback
                        </Button>
                    )}
                </Stack>

                {/* Sections Title */}
                <Typography sx={{ width: "100%", fontWeight: 700, fontSize: "15px", color: "#000000", mb: 2, textAlign: "center" }}>
                    Sessões Atreladas
                </Typography>

                {/* Sessions List */}
                <Stack spacing={"10px"} sx={{ width: "100%", alignItems: "center" }}>
                    {sessoes.map((sessao) => (
                        <Stack
                            key={sessao.id}
                            sx={{
                                width: "100%",
                                backgroundColor: "#F2F2F2",
                                borderRadius: "12px",
                                p: "16px",
                                boxSizing: "border-box"
                            }}
                            spacing={"12px"}
                        >
                            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>

                                {/* Date Badge & Title Area */}
                                <Stack direction="row" spacing={"12px"} sx={{ alignItems: "center" }}>
                                    {/* Date Badge */}
                                    <Stack
                                        sx={{
                                            width: "44px",
                                            height: "44px",
                                            backgroundColor: "#DCE9FF",
                                            borderRadius: "12px",
                                            justifyContent: "center",
                                            alignItems: "center"
                                        }}
                                    >
                                        <Typography sx={{ fontWeight: 700, fontSize: "10.4px", color: "#006194", lineHeight: "10px" }}>
                                            {sessao.mes}
                                        </Typography>
                                        <Typography sx={{ fontWeight: 700, fontSize: "18.4px", color: "#006194", lineHeight: "18px", mt: "2px" }}>
                                            {sessao.dia}
                                        </Typography>
                                    </Stack>

                                    {/* Title & Subtitle */}
                                    <Stack>
                                        <Stack direction="row" sx={{ alignItems: "center" }} spacing={"8px"}>
                                            <Typography sx={{ fontWeight: 600, fontSize: "16px", color: "#0B1C30", lineHeight: "24px" }}>
                                                {sessao.titulo}
                                            </Typography>
                                            {sessao.concluida && (
                                                <Box sx={{ backgroundColor: "#DCE9FF", borderRadius: "9999px", p: "2px 8px" }}>
                                                    <Typography sx={{ fontWeight: 700, fontSize: "11px", color: "#006947", letterSpacing: "0.66px" }}>
                                                        Concluída
                                                    </Typography>
                                                </Box>
                                            )}
                                        </Stack>
                                        <Typography sx={{ fontWeight: 400, fontSize: "13px", color: "#3F4850", lineHeight: "20px" }}>
                                            {sessao.nomeProblema}
                                        </Typography>
                                    </Stack>
                                </Stack>
                            </Stack>

                            {/* Details Button */}
                            <Stack direction="row" sx={{ width: "100%", justifyContent: "flex-end" }}>
                                <Button
                                    endIcon={<ArrowForwardIosIcon sx={{ fontSize: "10px", color: "#006194" }} />}
                                    sx={{
                                        p: 0,
                                        textTransform: "none",
                                        fontWeight: 600,
                                        fontSize: "13px",
                                        color: "#006194",
                                        "&:hover": { backgroundColor: "transparent" }
                                    }}
                                >
                                    Detalhe
                                </Button>
                            </Stack>
                        </Stack>
                    ))}
                </Stack>
            </Stack>
        </Box>
    );


};