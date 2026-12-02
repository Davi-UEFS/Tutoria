import { useState } from "react";
import type { FormEvent } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import AppScreenHeader from "../../../shared/components/AppScreenHeader";
import CustomInput from "../../../shared/components/CustomInput";
import VerticalLogo from "../../../shared/components/VerticalLogo";
import { authService } from "../../../shared/services/authService";

export default function RedefinirSenhaPage() {
  const navigate = useNavigate();

  const [successMessage, setSuccessMessage] = useState("");
  const [codigo, setCodigo] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [reenviando, setReenviando] = useState(false);

  const handleSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault();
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
      setLoading(true);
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
    } finally {
      setLoading(false);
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
      setReenviando(true);
      await authService.solicitarRecuperacao({
        email: email,
      });

      setSuccessMessage("Novo código enviado!");
    } catch {
      setErrorMessage("Não foi possível reenviar o código.");
    } finally {
      setReenviando(false);
    }
  };

  return (
    <main
      style={{
        display: "grid",
        minHeight: "100vh",
        placeItems: "center",
        padding: "20px",
        backgroundColor: "var(--tutoria-painel, #FFFFFF)",
        fontFamily: "Poppins, sans-serif",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: "360px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "20px",
        }}
      >
        <Box
          sx={{
            display: "flex",
            width: "100%",
            justifyContent: "flex-start",
          }}
        >
          <AppScreenHeader
            title=""
            onBack={() => navigate(-1)}
            sx={{
              py: 0,
              ml: 0,
            }}
          />
        </Box>

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            textAlign: "center",
            width: "100%",
          }}
        >
          <VerticalLogo className="logo" height={53} width={247} />
          <Typography
            variant="h6"
            component="h1"
            sx={{
              fontWeight: 700,
              fontFamily: "'Poppins', sans-serif",
              fontSize: "20px",
              mt: 2,
              color: "text.primary",
            }}
          >
            Redefinir senha
          </Typography>
          <Typography
            sx={{
              fontSize: "13px",
              color: "text.secondary",
              fontFamily: "'Poppins', sans-serif",
              mt: 0.5,
              maxWidth: "300px",
            }}
          >
            Digite o código de 6 dígitos enviado para seu e-mail e informe a nova senha.
          </Typography>
        </Box>

        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit}
          sx={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          <CustomInput
            variantType="text"
            question="Código de verificação:"
            placeholder="512207"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            maxWidth="100%"
          />

          <Button
            variant="outlined"
            color="primary"
            onClick={handleResendCode}
            disabled={reenviando}
            sx={{
              width: "100%",
              height: "40px",
              borderRadius: "8px",
              fontFamily: "'Poppins', sans-serif",
              fontSize: "13px",
              fontWeight: 600,
              textTransform: "none",
            }}
          >
            {reenviando ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              "Reenviar código"
            )}
          </Button>

          {successMessage && (
            <Alert
              severity="success"
              sx={{
                borderRadius: "8px",
                fontSize: "13px",
                fontFamily: "'Poppins', sans-serif",
                py: 0.5,
              }}
            >
              {successMessage}
            </Alert>
          )}

          <CustomInput
            variantType="password"
            question="Nova senha:"
            placeholder="Digite sua nova senha"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            maxWidth="100%"
            isHideable
          />

          {errorMessage && (
            <Alert
              severity="error"
              sx={{
                borderRadius: "8px",
                fontSize: "13px",
                fontFamily: "'Poppins', sans-serif",
                py: 0.5,
              }}
            >
              {errorMessage}
            </Alert>
          )}

          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={loading}
            disableElevation
            sx={{
              width: "100%",
              height: "44px",
              borderRadius: "8px",
              fontFamily: "'Poppins', sans-serif",
              fontSize: "14px",
              fontWeight: 600,
              textTransform: "none",
              mt: 1,
            }}
          >
            {loading ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              "Redefinir"
            )}
          </Button>

          <Box sx={{ display: "flex", justifyContent: "center", mt: 0.5 }}>
            <Button
              variant="text"
              onClick={() => navigate("/login")}
              sx={{
                color: "text.secondary",
                fontFamily: "'Poppins', sans-serif",
                fontSize: "13px",
                textTransform: "none",
                fontWeight: 500,
                "&:hover": {
                  color: "primary.main",
                  backgroundColor: "transparent",
                },
              }}
            >
              Lembrou a senha?{" "}
              <Box
                component="span"
                sx={{ color: "primary.main", fontWeight: 600, ml: 0.5 }}
              >
                Voltar ao login
              </Box>
            </Button>
          </Box>
        </Box>
      </section>
    </main>
  );
}