import Header from "../../../shared/components/AppScreenHeader";
import { Box, Button, IconButton, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import Stack from "@mui/material/Stack";
import DeleteIcon from "@mui/icons-material/Delete";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import TextButton from "../../../shared/components/TextButton";
import Divider from "@mui/material/Divider";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import MenuIcon from "@mui/icons-material/Menu";

export default function ProblemasPage() {
    const navigate = useNavigate();
    return (
        <Box
            sx={{
                minHeight: "100vh"
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem 1.25rem',
                    borderBottom: '1px solid #f0f0f0'
                }}
            >
                <VerticalLogo height={28} width={130} />
                <IconButton edge="end">
                    <MenuIcon sx={{ color: '#004d80' }} />
                </IconButton>
            </Box>

            <Stack sx={{ maxWidth: "450px", margin: "0 auto", padding: "1rem", justifyContent: "center", alignItems: "center" }}>

                <Stack sx={{ width: "100%", justifyContent: "left"}}>
                    <Header title="[Nome da turma]" onBack={() => navigate(-1)} />

                </Stack>

                <Button
                    id="create-problem-button"
                    fullWidth
                    variant={"contained"}
                    color={"primary"}
                    startIcon={<AddIcon />}
                    //onClick={() => navigate("")}
                    sx={{ maxWidth: "360px" }}
                >
                    Criar novo problema
                </Button>


                <Stack direction="row" sx={{ width: "100%", maxWidth: "sm", justifyContent: "space-between", alignItems: "center", mt: 2 }}>

                    <Stack direction="row" sx={{ justifyContent: "left", alignItems: "center" }}>

                        <CalendarMonthIcon />

                        <Typography
                            sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 16, color: "black" }}
                        >
                            Todos os problemas
                        </Typography>
                    </Stack>

                    <IconButton
                        id="filter-button"
                        //onClick={() => navigate("")}
                        color="primary"
                    >
                        <FilterAltIcon />
                    </IconButton>

                </Stack>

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
                                Problema 1
                            </Typography>

                            <IconButton
                                id="delete-problem-button"
                                //onClick={() => navigate("")}
                                sx={{ color: "#DC2626" }}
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
                                    01/01/2024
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
                                    31/6/2024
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
                                    00 sessões realizadas
                                </Typography>
                            </Stack>

                            <Box sx={{ backgroundColor: "#ffd7b8", borderRadius: "5px", padding: "2px 5px" }}>
                                <Typography
                                    sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "secondary.dark" }}
                                >
                                    0/10
                                </Typography>
                            </Box>
                        </Stack>


                        <Stack
                            direction="row"
                            sx={{ justifyContent: "right", alignItems: "center", width: "100%" }}
                        >
                            <TextButton
                                text="Ver detalhes"
                                onClick={() => { }}
                            />
                        </Stack>
                    </Stack>
                </Box>
            </Stack>
        </Box>
    );
}