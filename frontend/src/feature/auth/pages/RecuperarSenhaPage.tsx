import { Box, Button } from "@mui/material";
import AppScreenHeader from "../../../shared/components/AppScreenHeader";
import CustomInput from "../../../shared/components/CustomInput";
import { useState } from "react";
import { authService } from "../services/authService";
import { useNavigate } from "react-router-dom";


export default function RecuperarSenhaPage() {

    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const handleSubmit = async () => {
        setErrorMessage("");

        if (!email.trim()) {
            setErrorMessage("E-mail é obrigatório.");
            return;
        }

        if (!email.includes("@") || !email.includes(".")) {
            setErrorMessage("Digite um e-mail válido.");
            return;
        }

        try {
            await authService.solicitarRecuperacao({
                email: email.trim(),
            });

            sessionStorage.setItem("recuperacaoEmail", email.trim());

            navigate("/redefinir-senha");
        } catch (error) {
            setErrorMessage("Não foi possível solicitar a recuperação.");
        }
    };

    return (
        <main
            style={{
                minHeight: "100vh",
                boxSizing: "border-box",
                padding: "24px 20px",
                backgroundColor: "#FFFFFF",
                fontFamily: "Poppins, sans-serif",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
            }}
        >
            <Box
                sx={{
                    width: "100%",
                    maxWidth: "340px",
                    margin: "0 auto",
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                <AppScreenHeader
                    title="Solicitar recuperação"
                    onBack={() => navigate('/login')}
                    sx={{
                        py: 2.5,
                        ml: 0,
                        "& .MuiTypography-root": {
                            fontSize: 20,
                            lineHeight: 1.2,
                        },
                    }}
                />

                <CustomInput
                    variantType="email"
                    question="E-MAIL PARA REDEFINIÇÃO"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    questionSx={{
                        fontFamily: "Poppins, sans-serif",
                        fontWeight: 500,
                        fontSize: "11px",
                        lineHeight: "14.8px",
                        letterSpacing: "0.49px",
                        color: "#64748B",
                    }}
                    sx={{
                        "& .MuiOutlinedInput-root": {
                            height: "42px",
                            backgroundColor: "#F8FAFC",
                            borderRadius: "11.83px",

                            "& fieldset": {
                                borderColor: "#E2E8F0",
                            },

                            "&:hover fieldset": {
                                borderColor: "#E2E8F0",
                            },

                            "&.Mui-focused fieldset": {
                                borderColor: "#E2E8F0",
                            },
                        },

                        "& .MuiOutlinedInput-input": {
                            fontFamily: "Poppins, sans-serif",
                            fontSize: "12px",
                            fontWeight: 600,
                            lineHeight: "15.8px",
                            letterSpacing: "0px",
                            color: "#62718B",

                            "&::placeholder": {
                                color: "#62718B",
                                opacity: 1,
                            },
                        },
                    }}
                />

                {errorMessage && (
                    <Box
                        sx={{
                            color: "#DC2626",
                            fontFamily: "Poppins, sans-serif",
                            fontSize: "12px",
                            marginTop: "4px",
                        }}
                    >
                        {errorMessage}
                    </Box>
                )}
            </Box>

            <Box
                sx={{
                    width: "100%",
                    maxWidth: "340px",
                    margin: "auto auto 20px auto",
                }}
            >
                <Button
                    variant="contained"
                    fullWidth
                    onClick={handleSubmit}
                    sx={{
                        width: "100%",
                        height: "48px",
                        borderRadius: "10px",
                        backgroundColor: "primary.main",
                        fontFamily: "Poppins, sans-serif",
                        fontSize: "12px",
                        fontWeight: 700,
                        textTransform: "none",
                        boxShadow: "none",
                    }}
                >
                    Solicitar redefinição
                </Button>
            </Box>
        </main>
    );
}