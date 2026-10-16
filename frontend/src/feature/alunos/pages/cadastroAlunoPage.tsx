import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Box, Button, Grid, Paper, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../landing/LandingPage/components/PageHeader';
import CustomInput from '../../../shared/components/CustomInput';
import { alunoService } from '../services/alunoService';
import AppPhotoUpload from '../../../shared/components/AppPhotoUpload';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';

const TAMANHO_MAXIMO_FOTO = 1 * 1024 * 1024; // 1MB
const TIPOS_ACEITOS = ['image/png', 'image/jpeg'];

// Largura do container central. Acima dela o card aparece;
// na largura dela (ou menor) o card some e ficam só os campos.
const LARGURA_CARD = 640;
const COM_CARD = `@media (min-width: ${LARGURA_CARD + 1}px)`;

export default function CadastroAlunoDesktopPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    nome: '',
    matricula: '',
    email: '',
    senha: '',
    confirmarSenha: '',
  });

  const [foto, setFoto] = useState<File | null>(null);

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
      alert('Envie uma imagem PNG ou JPG.');
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_FOTO) {
      alert('A fotografia deve ter no máximo 1MB.');
      return;
    }
    setFoto(arquivo);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (formData.senha !== formData.confirmarSenha) {
      alert('As senhas não coincidem!');
      return;
    }

    if (!foto) {
      alert('A fotografia de perfil é obrigatória para o carômetro.');
      return;
    }

    try {
      await alunoService.cadastrar({
        nome: formData.nome,
        matricula: formData.matricula,
        email: formData.email,
        senha: formData.senha,
        fotoPerfil: foto,
      });

      alert('Cadastro realizado com sucesso!');
      navigate('/login');
    } catch (error: any) {
      console.error('Erro na integração:', error);
      const mensagemErro =
        error.response?.data?.erro ||
        error.response?.data?.message ||
        'Erro ao conectar com o servidor.';
      alert(`Erro no cadastro: ${mensagemErro}`);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#fff',
        [COM_CARD]: { bgcolor: '#f5f6f8' },
      }}
    >
      <PageHeader />

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          py: 3,
          [COM_CARD]: { py: 6 },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            boxSizing: 'border-box',
            width: '100%',
            maxWidth: LARGURA_CARD,
            // Sem card: só espaçamento lateral
            px: 2,
            bgcolor: 'transparent',
            border: 'none',
            borderRadius: 0,
            // Com card
            [COM_CARD]: {
              p: 5,
              bgcolor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '16px',
            },
          }}
        >
          <AppScreenHeader
            title="Criar conta estudante"
            onBack={() => navigate('/login')}
            sx={{
              py: 0,
              ml: 0,
              bgcolor: 'transparent',
              '& .MuiTypography-root': {
                fontSize: { xs: 20, sm: 24 },
                fontWeight: 700,
                lineHeight: 1.2,
              },
            }}
          />
          <Typography sx={{ fontSize: '13px', color: 'text.secondary', mt: 0.5, mb: 3 }}>
            Preencha seus dados para habilitar o seu perfil nas salas PBL.
          </Typography>

          <form onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <AppPhotoUpload value={foto} onChange={handleSelecionarFoto} required />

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
                    type="password"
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
                    type="password"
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

              <Button
                type="submit"
                variant="contained"
                color="primary"
                disableElevation
                endIcon={<ArrowForwardIcon />}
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
                Concluir o meu cadastro
              </Button>
            </Box>
          </form>
        </Paper>
      </Box>
    </Box>
  );
}