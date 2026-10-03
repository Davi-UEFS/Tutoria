import { useState } from "react";
import { Box, Button } from "@mui/material";
import AppScreenHeader from "../../../shared/components/AppScreenHeader";
import CustomInput from "../../../shared/components/CustomInput";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/authService";


export default function RedefinirSenhaPage() {
    const navigate = useNavigate();

    const [successMessage, setSuccessMessage] = useState("");
    const [codigo, setCodigo] = useState("");
    const [novaSenha, setNovaSenha] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    const handleSubmit = async () => {
        setErrorMessage("");
        setSuccessMessage("");

        if (!codigo.trim()) {
            setErrorMessage("Digite o código de redefinição.");
            return;
        }

        if (!/^\d{6}$/.test(codigo)) {
            setErrorMessage("O código deve conter 6 números.");
            return;
        }

        if (!novaSenha.trim()) {
            setErrorMessage("Digite uma nova senha.");
            return;
        }

        if (novaSenha.length < 6) {
            setErrorMessage("A senha deve ter no mínimo 6 caracteres.");
            return;
        }

        const email = sessionStorage.getItem("recuperacaoEmail");

        if (!email) {
            setErrorMessage("Não foi possível identificar o e-mail.");
            return;
        }

        try {
            await authService.redefinirSenha({
                email: email,
                codigo: Number(codigo),
                novaSenha: novaSenha,
            });

            sessionStorage.removeItem("recuperacaoEmail");

            navigate("/login");
        } catch (error: any) {
            setErrorMessage(
                error.response?.data?.message ||
                error.response?.data?.erro ||
                "Código inválido ou expirado."
            );
        }
    };

    const handleResendCode = async () => {
        setErrorMessage("");
        setSuccessMessage("");

        const email = sessionStorage.getItem("recuperacaoEmail");

        if (!email) {
            setErrorMessage("Não foi possível identificar o e-mail.");
            return;
        }

        try {
            await authService.solicitarRecuperacao({
                email: email,
            });

            setSuccessMessage("Novo código enviado!");
        } catch (error) {
            setErrorMessage("Não foi possível reenviar o código.");
        }
    };

    return (
        <main
            style={{
                minHeight: "100vh",
                backgroundColor: "#FFFFFF",
                fontFamily: "Poppins, sans-serif",
                display: "flex",
                flexDirection: "column",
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
                    title="Redefinir senha"
                    sx={{
                        py: 2.5,
                        "& .MuiTypography-root": {
                            fontSize: 20,
                        },
                    }}
                />

                {/* Código de redefinição */}
                <CustomInput
                    variantType="text"
                    question="CÓDIGO DE REDEFINIÇÃO"
                    placeholder="512207"
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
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
                            color: "#62718B",
                        },
                    }}
                />

                {/* Reenviar código */}
                <Button
                    variant="contained"
                    fullWidth
                    onClick={handleResendCode}
                    sx={{
                        width: "340px",
                        height: "48px",
                        marginTop: "8px",
                        borderRadius: "10px",
                        backgroundColor: "primary.main",
                        fontFamily: "Poppins, sans-serif",
                        fontSize: "12px",
                        fontWeight: 700,
                        textTransform: "none",
                        boxShadow: "none",
                    }}
                >
                    Reenviar código
                </Button>

                {/* Feedback do reenvio */}
                {successMessage && (
                    <Box
                        sx={{
                            color: "#16A34A",
                            fontFamily: "Poppins, sans-serif",
                            fontSize: "12px",
                            marginTop: "4px",
                        }}
                    >
                        {successMessage}
                    </Box>
                )}
            </Box>

            {/* Parte inferior */}
            <Box
                sx={{
                    width: "100%",
                    maxWidth: "340px",
                    margin: "auto auto 20px auto",
                }}
            >
                <CustomInput
                    variantType="password"
                    question="NOVA SENHA"
                    placeholder="Digite sua nova senha"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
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
                            color: "#62718B",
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

                <Button
                    variant="contained"
                    fullWidth
                    onClick={handleSubmit}
                    sx={{
                        width: "340px",
                        height: "48px",
                        marginTop: "8px",
                        borderRadius: "10px",
                        backgroundColor: "primary.main",
                        fontFamily: "Poppins, sans-serif",
                        fontSize: "12px",
                        fontWeight: 700,
                        textTransform: "none",
                        boxShadow: "none",
                    }}
                >
                    Redefinir
                </Button>
            </Box>
        </main>
    );
}