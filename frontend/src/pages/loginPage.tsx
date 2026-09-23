import VerticalLogo from "../components/VerticalLogo";
import { CustomInput } from "../components/CustomInput";
import TextButton from "../components/TextButton";
import { useState } from "react";
import { Box, Button } from "@mui/material";
import LoginIcon from "@mui/icons-material/Login";

export default function Page() {

    const [password, setPassword] = useState("");
    const [email, setEmail] = useState("");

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
            <section style={{ width: "100%", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "20px" }}>

                <Box component="div" sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", maxWidth: "340px" }}>
                    <VerticalLogo className="logo" height={53} width={247} />
                    <p style={{ margin: "0 0 0px", maxWidth: "250px", lineHeight: "100%", paddingTop: "5px" }}>
                        Sua plataforma de aprendizado baseado em problemas.
                    </p>

                </Box>


                <CustomInput variantType="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />

                <CustomInput variantType="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <Box component="div" sx={{ display: "flex", justifyContent: "flex-end", width: "100%", maxWidth: "340px", paddingTop: "10px", paddingBottom: "10px" }}>
                    <TextButton variant="underline" text="Esqueceu a senha?" onClick={() => { }} />

                </Box>

                <Button variant="contained" color="secondary" startIcon={<LoginIcon />}
                    onClick={() => { }}
                    sx={{
                        width: "100%",
                        maxWidth: "340px",
                        fontFamily: "'Poppins', sans-serif",
                        fontWeight: 600,
                        fontSize: "20px",
                        textTransform: "none",
                        height: "56px",
                    }}
                >
                    Entrar
                </Button>

                <Box component="div" sx={{ color: "text.secondary", display: "flex", justifyContent: "center", width: "100%", maxWidth: "340px" }}>
                    Ainda não tem conta?
                    <span style={{ marginLeft: "5px" }}></span>
                    <TextButton variant="medium" text="Cadastre-se" onClick={() => { }} />

                </Box>

            </section>
        </main>
    );
}
