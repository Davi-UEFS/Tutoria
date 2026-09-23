import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Container, Grid, Button, Box } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';

// Importação dos seus componentes customizados
import AppTextField from '../components/common/AppTextField';
import AppPhotoUpload from '../components/common/AppPhotoUpload';
import AppScreenHeader from '../components/common/AppScreenHeader';

export default function CadastroAlunoPage() {
  const navigate = useNavigate();

  // Estado unificado dos campos de texto do formulário
  const [formData, setFormData] = useState({
    nome: '',
    matricula: '',
    email: '',
    senha: '',
    confirmarSenha: '',
  });

  // Estado exclusivo para o arquivo da fotografia
  const [foto, setFoto] = useState<File | null>(null);

  // Manipulador genérico para os campos de texto
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Envio do formulário via FormData para o Spring Boot (@ModelAttribute + MultipartFile)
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

    // Estrutura o FormData exatamente com as chaves esperadas pela API
    const data = new FormData();
    data.append('nome', formData.nome);
    data.append('matricula', formData.matricula);
    data.append('email', formData.email);
    data.append('senha', formData.senha);
    data.append('foto', foto);

    try {
      const response = await fetch('http://localhost:8080/api/alunos', {
        method: 'POST',
        body: data,
      });

      if (response.ok) {
        alert('Cadastro realizado com sucesso!');
        navigate('/'); // Redireciona para a tela inicial/login
      } else {
        const errorData = await response.json();
        alert(`Erro no cadastro: ${errorData.message || 'Verifique os dados enviados.'}`);
      }
    } catch (error) {
      console.error('Erro na integração:', error);
      alert('Erro ao conectar com o servidor.');
    }
  };

  return (
    <Container maxWidth="xs" sx={{ py: 3 }}>
      {/* Cabeçalho padrão de páginas do seu sistema */}
      <AppScreenHeader title="Criar conta" />

      <form onSubmit={handleSubmit}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
          {/* Componente Customizado de Upload da Fotografia */}
          <AppPhotoUpload
            value={foto}
            onChange={(file) => setFoto(file)}
            required
          />

          {/* Campo: Nome Completo */}
          <AppTextField
            label="Nome completo"
            placeholder="Ex: Rafael Silva Santos"
            name="nome"
            value={formData.nome}
            onChange={handleChange}
            required
          />

          {/* Campo: Número de Matrícula */}
          <AppTextField
            label="Número de Matrícula"
            placeholder="24159805"
            name="matricula"
            value={formData.matricula}
            onChange={handleChange}
            required
          />

          {/* Campo: E-mail acadêmico */}
          <AppTextField
            label="E-mail acadêmico"
            placeholder="nome@uefs.br"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          {/* Grid de Senhas (Lado a Lado) */}
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 6 }}>
              <AppTextField
                label="Senha"
                placeholder="Mínimo 8 caracteres"
                type="password"
                name="senha"
                value={formData.senha}
                onChange={handleChange}
                required
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <AppTextField
                label="Confirmar senha"
                placeholder="Repetir senha"
                type="password"
                name="confirmarSenha"
                value={formData.confirmarSenha}
                onChange={handleChange}
                required
              />
            </Grid>
          </Grid>

          {/* Botão Principal de Conclusão do Cadastro */}
          <Button
            type="submit"
            fullWidth
            variant="contained"
            size="large"
            endIcon={<ArrowForwardIcon />}
            sx={{
              mt: 1,
              py: 1.5,
              borderRadius: 3,
              backgroundColor: '#0066B3',
              textTransform: 'none',
              fontSize: '1rem',
              fontWeight: 700,
              fontFamily: '"Poppins", sans-serif',
              '&:hover': {
                backgroundColor: '#004C87',
              },
            }}
          >
            Concluir o meu cadastro
          </Button>
        </Box>
      </form>
    </Container>
  );
}