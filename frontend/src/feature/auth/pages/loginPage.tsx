import { useState, useEffect } from "react";
import type { SubmitEvent } from "react";
import { Box, Typography, CircularProgress } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from '@tanstack/react-query';

import VerticalLogo from "../../../shared/components/VerticalLogo";
import CustomInput from "../../../shared/components/CustomInput";
import TextButton from "../../../shared/components/TextButton";
import LoginButton from "../components/LoginButton";
import { authService, type LoginRequest } from "../../../shared/services/authService";
import AppScreenHeader from "../../../shared/components/AppScreenHeader";
import { isTokenValid, clearAuthSession } from "../../../shared/utils/authUtils";

export default function LoginPage() {

    const navigate = useNavigate();
    const queryClient = useQueryClient();


    const getHomePathForUser = (userData: any) => {
        const rawRole = [
            userData?.tipo,
            userData?.papel,
            userData?.role,
            userData?.perfil,
            userData?.cargo,
        ]
            .filter(Boolean)
            .map((value) => String(value).trim().toLowerCase())
            .find(Boolean);

        const isTutor =
            rawRole === "tutor" ||
            rawRole === "professor" ||
            rawRole === "docente" ||
            rawRole === "mentor";

        const isAdmin =
            rawRole === "administrador" ||
            rawRole === "admin";

        return isAdmin ? "/admin/tutores" : isTutor ? "/home-tutor" : "/home";
    };


    useEffect(() => {
        const token = localStorage.getItem("@token");
        const rawUser = localStorage.getItem("@user");

        if (!isTokenValid(token) || !rawUser) {
            clearAuthSession();
            return;
        }

        try {
            const user = JSON.parse(rawUser);
            navigate(getHomePathForUser(user), { replace: true });
        } catch {
            clearAuthSession();
        }
    }, [navigate]);


    const [formData, setFormData] = useState<LoginRequest>({
        email: "",
        senha: "",
    });
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);



    const handleSubmit = async (e?: SubmitEvent<HTMLFormElement>) => {
        if (e) e.preventDefault();
        setErrorMessage(null);

        if (!formData.email || !formData.senha) {
            setErrorMessage("Por favor, preencha todos os campos.");
            return;
        }

        try {
            setLoading(true);
            const data = await authService.login(formData);

            localStorage.setItem('@token', data.token);
            localStorage.setItem('@user', JSON.stringify(data));

            // Remove dados de uma possível sessão anterior.
            queryClient.removeQueries();

            const targetPath = getHomePathForUser(data);
            navigate(targetPath, { replace: true });
        } catch (err: any) {
            let message = "Ocorreu um erro ao tentar entrar. Tente novamente.";

            if (!err.response) {
                // Backend desligado, falha de conexão ou timeout                
                message = "Não foi possível conectar ao servidor. Verifique sua conexão ou tente novamente mais tarde.";
            } else if (err.response.status === 401) {
                // Credenciais realmente inválidas
                message = err.response.data?.erro || err.response.data?.message ||
                    "E-mail ou senha incorretos.";
            } else if (err.response.status >= 500) {
                // Erro interno no servidor / gateway
                message = "Serviço temporariamente indisponível. Tente novamente mais tarde.";
            } else {
                message = err.response.data?.erro || err.response.data?.message ||
                    message;
            }

            setErrorMessage(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main
            style={{
                display: "grid",
                minHeight: "100vh",
                placeItems: "center",
                padding: "10px",
                fontFamily: "Poppins, sans-serif",
            }}
        >
            <section
                style={{
                    width: "100%",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "20px",
                }}
            >
                <Box
                    component="div"
                    sx={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "left",
                        alignItems: "left",
                        width: "100%",
                        maxWidth: "340px",
                    }}
                >
                    <AppScreenHeader
                        title=""
                        onBack={() => navigate('/', { replace: true })}
                    />
                </Box>

                <Box
                    component="div"
                    sx={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        alignItems: "center",
                        width: "100%",
                        maxWidth: "340px",
                    }}
                >
                    <VerticalLogo className="logo" height={53} width={247} />
                    <p
                        style={{
                            margin: "0 0 0px",
                            maxWidth: "250px",
                            lineHeight: "100%",
                            paddingTop: "5px",
                        }}
                    >
                        Sua plataforma de aprendizado baseado em problemas.
                    </p>
                </Box>

                {errorMessage && (
                    <Typography data-testid="error-message"
                        sx={{
                            color: "error.main",
                            fontSize: "14px",
                            maxWidth: "340px",
                        }}
                    >
                        {errorMessage}
                    </Typography>
                )}

                <CustomInput
                    variantType="email"
                    value={formData.email}
                    maxWidth="340px"
                    onChange={(e) =>
                        setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                />

                <CustomInput
                    variantType="password"
                    value={formData.senha}
                    maxWidth="340px"
                    onChange={(e) =>
                        setFormData((prev) => ({ ...prev, senha: e.target.value }))
                    }
                />

                <Box
                    component="div"
                    sx={{
                        display: "flex",
                        justifyContent: "flex-end",
                        width: "100%",
                        maxWidth: "340px",
                        paddingTop: "10px",
                        paddingBottom: "10px",
                    }}
                >
                    <TextButton
                        variant="underline"
                        text="Esqueceu a senha?"
                        onClick={() => navigate("/recuperar-senha")}

                    />
                </Box>

                {loading ? (
                    <CircularProgress color="secondary" />
                ) : (
                    <LoginButton text="Entrar" onClick={handleSubmit} />
                )}

                <Box
                    component="div"
                    sx={{
                        color: "text.secondary",
                        display: "flex",
                        justifyContent: "center",
                        width: "100%",
                        maxWidth: "340px",
                    }}
                >
                    Ainda não tem conta?
                    <span style={{ marginLeft: "5px" }}></span>
                    <TextButton
                        variant="medium"
                        text="Cadastre-se"
                        onClick={() => navigate("/cadastro")}
                    />
                </Box>
            </section>
        </main>
    );
}