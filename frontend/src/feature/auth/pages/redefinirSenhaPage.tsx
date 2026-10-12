import { useState } from "react";
import { Box, Button, Paper } from "@mui/material";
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
                minHeight: '100vh',
                backgroundColor: '#F8FAFC',
                fontFamily: 'Poppins, sans-serif',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px 16px',
            }}
        >
            <Box sx={{ width: '100%', maxWidth: '460px' }}>
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 2.5, md: 4 },
                        borderRadius: 4,
                        border: '1px solid #E0E0E0',
                        backgroundColor: '#FFFFFF',
                        boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)',
                    }}
                >
                    <AppScreenHeader
                        title="Redefinir senha"
                        onBack={() => navigate('/login')}
                        sx={{
                            py: 0,
                            mb: 2,
                            '& .MuiTypography-root': {
                                fontSize: 20,
                            },
                        }}
                    />

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                        <CustomInput
                            variantType="text"
                            question="CÓDIGO DE REDEFINIÇÃO"
                            placeholder="512207"
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value)}
                            questionSx={{
                                fontFamily: 'Poppins, sans-serif',
                                fontWeight: 600,
                                fontSize: '12px',
                                lineHeight: '14.8px',
                                letterSpacing: '0.49px',
                                color: '#475569',
                            }}
                            sx={{
                                width: '100%',
                                '& .MuiOutlinedInput-root': {
                                    height: '52px',
                                    backgroundColor: '#F8FAFC',
                                    borderRadius: '12px',

                                    '& fieldset': {
                                        borderColor: '#E2E8F0',
                                        borderWidth: '1.5px',
                                    },

                                    '&:hover fieldset': {
                                        borderColor: '#CBD5E1',
                                    },

                                    '&.Mui-focused fieldset': {
                                        borderColor: '#0066B3',
                                    },
                                },

                                '& .MuiOutlinedInput-input': {
                                    fontFamily: 'Poppins, sans-serif',
                                    fontSize: '14px',
                                    fontWeight: 600,
                                    color: '#334155',
                                },
                            }}
                        />

                        <Button
                            variant="contained"
                            fullWidth
                            onClick={handleResendCode}
                            sx={{
                                width: '100%',
                                height: '48px',
                                borderRadius: '10px',
                                backgroundColor: '#0066B3',
                                fontFamily: 'Poppins, sans-serif',
                                fontSize: '14px',
                                fontWeight: 700,
                                textTransform: 'none',
                                boxShadow: 'none',
                                '&:hover': {
                                    backgroundColor: '#005290',
                                    boxShadow: 'none',
                                },
                            }}
                        >
                            Reenviar código
                        </Button>

                        {successMessage && (
                            <Box
                                sx={{
                                    color: '#16A34A',
                                    fontFamily: 'Poppins, sans-serif',
                                    fontSize: '12px',
                                }}
                            >
                                {successMessage}
                            </Box>
                        )}

                        <CustomInput
                            variantType="password"
                            question="NOVA SENHA"
                            placeholder="Digite sua nova senha"
                            value={novaSenha}
                            onChange={(e) => setNovaSenha(e.target.value)}
                            questionSx={{
                                fontFamily: 'Poppins, sans-serif',
                                fontWeight: 600,
                                fontSize: '12px',
                                lineHeight: '14.8px',
                                letterSpacing: '0.49px',
                                color: '#475569',
                            }}
                            sx={{
                                width: '100%',
                                '& .MuiOutlinedInput-root': {
                                    height: '52px',
                                    backgroundColor: '#F8FAFC',
                                    borderRadius: '12px',

                                    '& fieldset': {
                                        borderColor: '#E2E8F0',
                                        borderWidth: '1.5px',
                                    },

                                    '&:hover fieldset': {
                                        borderColor: '#CBD5E1',
                                    },

                                    '&.Mui-focused fieldset': {
                                        borderColor: '#0066B3',
                                    },
                                },

                                '& .MuiOutlinedInput-input': {
                                    fontFamily: 'Poppins, sans-serif',
                                    fontSize: '14px',
                                    fontWeight: 600,
                                    color: '#334155',
                                },
                            }}
                        />

                        {errorMessage && (
                            <Box
                                sx={{
                                    color: '#DC2626',
                                    fontFamily: 'Poppins, sans-serif',
                                    fontSize: '12px',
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
                                width: '100%',
                                height: '48px',
                                borderRadius: '10px',
                                backgroundColor: '#0066B3',
                                fontFamily: 'Poppins, sans-serif',
                                fontSize: '14px',
                                fontWeight: 700,
                                textTransform: 'none',
                                boxShadow: 'none',
                                '&:hover': {
                                    backgroundColor: '#005290',
                                    boxShadow: 'none',
                                },
                            }}
                        >
                            Redefinir
                        </Button>
                    </Box>
                </Paper>
            </Box>
        </main>
    );
}