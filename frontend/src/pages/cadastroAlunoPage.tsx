import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Container, Grid, Button, Box } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';

// Importação dos seus componentes e do service
import AppPhotoUpload from '../components/common/AppPhotoUpload';
import AppScreenHeader from '../components/common/AppScreenHeader';
import CustomInput from '../components/CustomInput';
import { alunoService } from '../services/alunoService'; // Importação corrigida

export default function CadastroAlunoPage() {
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
      // Executa a requisição encapsulada pelo Axios no service
      await alunoService.cadastrar({
        nome: formData.nome,
        matricula: formData.matricula,
        email: formData.email,
        senha: formData.senha,
        fotoPerfil: foto,
      });

      alert('Cadastro realizado com sucesso!');
      navigate('/');
    } catch (error: any) {
      console.error('Erro na integração:', error);
      const mensagemErro = error.response?.data?.erro || error.response?.data?.message || 'Erro ao conectar com o servidor.';
      alert(`Erro no cadastro: ${mensagemErro}`);
    }
  };

  return (
    <Container maxWidth="xs" sx={{ py: 3 }}>
      <AppScreenHeader title="Criar conta" />

      <form onSubmit={handleSubmit}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
          <AppPhotoUpload
            value={foto}
            onChange={(file) => setFoto(file)}
            required
          />

          <CustomInput
            type="text"
            placeholder="Ex: Rafael Silva Santos"
            name="nome"
            icon={null}
            question="Nome completo:"
            value={formData.nome}
            onChange={handleChange}
            required
          />

          <CustomInput
            type="text"
            placeholder="24159805"
            name="matricula"
            icon={null}
            question="Número de Matrícula:"
            value={formData.matricula}
            onChange={handleChange}
            required
          />

          <CustomInput
            type="email"
            placeholder="nome@uefs.br"
            name="email"
            icon={null}
            question="E-mail acadêmico:"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <Grid container spacing={0.5}>
            <Grid size={{ xs: 6 }}>
              <CustomInput
                type="password"
                placeholder="Mínimo 6 caracteres"
                name="senha"
                icon={null}
                question="Senha:"
                value={formData.senha}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <CustomInput
                placeholder="Repetir senha"
                type="password"
                question="Confirmar senha:"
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
            endIcon={<ArrowForwardIcon />}
            sx={{
              width: "100%",
              fontFamily: "'Poppins', sans-serif",
              fontWeight: 600,
              fontSize: "18px",
              textTransform: "none",
              height: "56px",
              borderRadius: "15px",
              mt: 1,
            }}
          >
            Concluir o meu cadastro
          </Button>
        </Box>
      </form>
    </Container>
  );
}