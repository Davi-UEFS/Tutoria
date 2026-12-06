import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Checkbox,
  Link,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Paper,
  Snackbar,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import PageHeaderCadastro from '../components/PageHeaderCadastro';
import CustomInput from '../../../shared/components/CustomInput';
import { alunoService } from '../../../shared/services/alunoService';
import AppPhotoUpload from '../../../shared/components/AppPhotoUpload';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import DesktopBrandPanel from '../../../shared/components/DesktopBrandPanel';

const TAMANHO_MAXIMO_FOTO = 1 * 1024 * 1024; // 1MB
const TIPOS_ACEITOS = ['image/png', 'image/jpeg'];

// O layout compacto é usado diretamente até o breakpoint desktop,
// evitando uma terceira versão intermediária da tela.
const DESKTOP = '@media (min-width: 900px)';
const LARGURA_FORMULARIO = 640;

export default function CadastroAlunoDesktopPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    nome: '',
    matricula: '',
    email: '',
    senha: '',
    confirmarSenha: '',
  });

  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [foto, setFoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [sucessoModalAberto, setSucessoModalAberto] = useState(false);
  const [emailParaConfirmacao, setEmailParaConfirmacao] = useState(
    () => sessionStorage.getItem('confirmacaoAlunoEmail') || '',
  );
  const [aguardandoConfirmacao, setAguardandoConfirmacao] = useState(
    () => Boolean(sessionStorage.getItem('confirmacaoAlunoEmail')),
  );
  const [codigo, setCodigo] = useState('');
  const [reenviando, setReenviando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState('');
  const [snackbarErro, setSnackbarErro] = useState<{
    open: boolean;
    message: string;
  }>({
    open: false,
    message: '',
  });

  const mostrarErro = (mensagem: string) => {
    setSnackbarErro({
      open: true,
      message: mensagem,
    });
  };

  const handleIrParaLogin = () => {
    setSucessoModalAberto(false);
    navigate('/login');
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelecionarFoto = (arquivo: File | null) => {
    if (!arquivo) {
      setFoto(null);
      return;
    }
    if (!TIPOS_ACEITOS.includes(arquivo.type)) {
      mostrarErro('Envie uma imagem PNG ou JPG.');
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_FOTO) {
      mostrarErro('A fotografia deve ter no máximo 1MB.');
      return;
    }
    setFoto(arquivo);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (formData.senha !== formData.confirmarSenha) {
      mostrarErro('As senhas não coincidem!');
      return;
    }

    if (!foto) {
      mostrarErro('A fotografia de perfil é obrigatória para o carômetro.');
      return;
    }

    if (!aceitouTermos) {
      mostrarErro('Você precisa aceitar os Termos de Uso para concluir o cadastro.');
      return;
    }

    try {
      setLoading(true);
      await alunoService.cadastrar({
        nome: formData.nome,
        matricula: formData.matricula,
        email: formData.email,
        senha: formData.senha,
        fotoPerfil: foto,
      });

      setEmailParaConfirmacao(formData.email);
      sessionStorage.setItem('confirmacaoAlunoEmail', formData.email);
      setAguardandoConfirmacao(true);
    } catch (error: any) {
      console.error('Erro na integração:', error);
      const mensagemErro =
        error.response?.data?.erro ||
        error.response?.data?.message ||
        'Erro ao conectar com o servidor.';
      mostrarErro(`Erro no cadastro: ${mensagemErro}`);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmarEmail = async (e: FormEvent) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(codigo)) {
      mostrarErro('O código deve conter 6 números.');
      return;
    }

    try {
      setLoading(true);
      await alunoService.confirmarEmail(emailParaConfirmacao, Number(codigo));
      sessionStorage.removeItem('confirmacaoAlunoEmail');
      setSucessoModalAberto(true);
    } catch (error: any) {
      const mensagemErro =
        error.response?.data?.erro ||
        error.response?.data?.message ||
        'Código de confirmação inválido ou expirado.';
      mostrarErro(mensagemErro);
    } finally {
      setLoading(false);
    }
  };

  const handleReenviarCodigo = async () => {
    try {
      setReenviando(true);
      setMensagemSucesso('');
      await alunoService.reenviarCodigo(emailParaConfirmacao);
      setMensagemSucesso('Se a conta estiver aguardando confirmação, enviaremos um novo código.');
    } catch {
      mostrarErro('Não foi possível reenviar o código. Tente novamente.');
    } finally {
      setReenviando(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'var(--tutoria-painel, #fff)',
        [DESKTOP]: {
            height: '100vh',
            overflowY: 'auto',
            flexDirection: 'row',
            bgcolor: 'var(--tutoria-painel, #fff)',
          },
        }}
      >
        <Box
          sx={{
            display: 'block',
            [DESKTOP]: { display: 'none' },
          }}
        >
          <PageHeaderCadastro />
        </Box>

        <DesktopBrandPanel />

        <Box
          sx={{
            flex: 1,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            py: 3,
            [DESKTOP]: {
              alignItems: 'center',
              boxSizing: 'border-box',
              minWidth: 0,
              px: { md: 5, lg: 9 },
              py: 3,
            },
          }}
        >
          <Paper
          elevation={0}
          sx={{
            boxSizing: 'border-box',
            width: '100%',
            maxWidth: LARGURA_FORMULARIO,
            // Sem card: só espaçamento lateral
            px: 2,
            bgcolor: 'transparent',
            border: 'none',
            borderRadius: 0,
            // Com card
            [DESKTOP]: {
              maxWidth: 540,
              p: 0,
              bgcolor: 'transparent',
              border: 'none',
              borderRadius: 0,
            },
          }}
        >
          <AppScreenHeader
            title={aguardandoConfirmacao ? 'Confirmar e-mail' : 'Criar conta estudante'}
            onBack={() => navigate('/login')}
            sx={{
              py: 0,
              ml: 0,
              bgcolor: 'transparent',
              '& .MuiTypography-root': {
                fontSize: { xs: 20, sm: 24 },
                fontWeight: 700,
                lineHeight: 1.2,
                [DESKTOP]: {
                  fontSize: 30,
                  color: 'primary.main',
                },
              },
            }}
          />
          <Typography sx={{ fontSize: '13px', color: 'text.secondary', mt: 0.5, mb: 3, [DESKTOP]: { mb: 2 } }}>
            {aguardandoConfirmacao
              ? `Digite o código de 6 dígitos enviado para ${emailParaConfirmacao} para ativar sua conta.`
              : 'Preencha seus dados para habilitar o seu perfil nas salas PBL.'}
          </Typography>

          {aguardandoConfirmacao ? (
            <Box component="form" onSubmit={handleConfirmarEmail} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <CustomInput
                type="text"
                maxWidth="100%"
                placeholder="123456"
                question="Código de confirmação"
                value={codigo}
                onChange={(event) => setCodigo(event.target.value)}
                required
              />
              {mensagemSucesso && <Alert severity="success">{mensagemSucesso}</Alert>}
              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={loading || reenviando}
                disableElevation
                sx={{
                  width: '100%',
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 600,
                  fontSize: '14px',
                  textTransform: 'none',
                  height: '44px',
                  borderRadius: '8px',
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Confirmar e-mail'}
              </Button>
              <Button
                type="button"
                variant="outlined"
                color="primary"
                disabled={loading || reenviando}
                onClick={handleReenviarCodigo}
                sx={{ textTransform: 'none', borderRadius: '8px' }}
              >
                {reenviando ? <CircularProgress size={20} color="inherit" /> : 'Reenviar código'}
              </Button>
            </Box>
          ) : (
          <form onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, [DESKTOP]: { gap: 1.5 } }}>
              <AppPhotoUpload value={foto} onChange={handleSelecionarFoto} required compact />

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <CustomInput
                    type="text"
                    maxWidth="100%"
                    placeholder="Ex: Rafael Silva Santos"
                    name="nome"
                    icon={null}
                    question="Nome completo"
                    value={formData.nome}
                    onChange={handleChange}
                    required
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <CustomInput
                    type="text"
                    maxWidth="100%"
                    placeholder="24159805"
                    name="matricula"
                    icon={null}
                    question="Número de Matrícula"
                    value={formData.matricula}
                    onChange={handleChange}
                    required
                  />
                </Grid>
              </Grid>

              <CustomInput
                type="email"
                width="100%"
                maxWidth="100%"
                placeholder="nome@uefs.br"
                name="email"
                icon={null}
                question="E-mail acadêmico"
                value={formData.email}
                onChange={handleChange}
                required
              />

              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <CustomInput
                    variantType="password"
                    maxWidth="100%"
                    placeholder="Mínimo 6 caracteres"
                    name="senha"
                    icon={null}
                    question="Senha"
                    value={formData.senha}
                    onChange={handleChange}
                    required
                  />
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <CustomInput
                    variantType="password"
                    maxWidth="100%"
                    placeholder="Repetir senha"
                    question="Confirmar senha"
                    name="confirmarSenha"
                    value={formData.confirmarSenha}
                    onChange={handleChange}
                    required
                  />
                </Grid>
              </Grid>

              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
                <Checkbox
                  id="aceite-termos"
                  checked={aceitouTermos}
                  onChange={(event) => setAceitouTermos(event.target.checked)}
                  disabled={loading}
                  sx={{ p: 0.5 }}
                />
                <Typography component="div" variant="body2" sx={{ pt: 0.5, lineHeight: 1.6 }}>
                  <label htmlFor="aceite-termos">Li e aceito os </label>
                  <Link component={RouterLink} to="/termos-de-uso" target="_blank" rel="noopener noreferrer">
                    Termos de Uso e Condições de Serviço
                  </Link>
                  {', incluindo as informações de privacidade e uso da foto no carômetro.'}
                </Typography>
              </Box>

              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={loading}
                disableElevation
                endIcon={!loading ? <ArrowForwardIcon /> : undefined}
                sx={{
                  width: '100%',
                  fontFamily: "'Poppins', sans-serif",
                  fontWeight: 600,
                  fontSize: '14px',
                  textTransform: 'none',
                  height: '44px',
                  borderRadius: '8px',
                  [DESKTOP]: {
                    height: '42px',
                  },
                }}
              >
                {loading ? <CircularProgress size={24} color="inherit" /> : 'Concluir o meu cadastro'}
              </Button>
            </Box>
          </form>
          )}
        </Paper>
      </Box>

      {/* Popup de sucesso: só redireciona quando o usuário clica em OK */}
      <Dialog
        open={sucessoModalAberto}
        onClose={handleIrParaLogin}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            textAlign: 'center',
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3, mb: 0.5 }}>
          <CheckCircleOutlineRoundedIcon color="success" sx={{ fontSize: 56 }} />
        </Box>
        <DialogTitle sx={{ textAlign: 'center', pt: 1, pb: 1 }}>
          E-mail confirmado com sucesso!
        </DialogTitle>
        <DialogContent sx={{ pb: 1 }}>
          <DialogContentText sx={{ color: 'text.secondary', fontSize: '14px', textAlign: 'center' }}>
            Sua conta está ativa. Clique em OK para acessar a tela de login.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 3, pt: 1 }}>
          <Button
            onClick={handleIrParaLogin}
            variant="contained"
            color="primary"
            autoFocus
            sx={{
              minWidth: '120px',
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 600,
              borderRadius: '8px',
              textTransform: 'none',
              px: 4,
              py: 1,
            }}
          >
            OK
          </Button>
        </DialogActions>
      </Dialog>

      {/* Feedback de erro com Snackbar e Alert do MUI */}
      <Snackbar
        open={snackbarErro.open}
        autoHideDuration={6000}
        onClose={() => setSnackbarErro({ open: false, message: '' })}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
      >
        <Alert
          severity="error"
          variant="filled"
          onClose={() => setSnackbarErro({ open: false, message: '' })}
          sx={{
            borderRadius: '12px',
            fontFamily: "'Poppins', sans-serif",
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.12)',
            fontWeight: 500,
          }}
        >
          {snackbarErro.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}