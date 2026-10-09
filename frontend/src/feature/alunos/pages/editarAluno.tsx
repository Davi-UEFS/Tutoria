import React, { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Box, Button, Typography, Paper, Avatar, Link, IconButton } from '@mui/material';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import MenuIcon from '@mui/icons-material/Menu';
import { alunoService } from '../services/alunoService';
import { useNavigate } from 'react-router-dom';
import VerticalLogo from '../../../shared/components/VerticalLogo';
import CustomInput from '../../../shared/components/CustomInput';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';

export const EditarAluno: React.FC = () => {
  const navigate = useNavigate();

  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [email, setEmail] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(false);

  // Preenche o formulário com os dados do usuário logado (via /me)
  useEffect(() => {
    alunoService
      .buscarMeuPerfil()
      .then((usuario) => {
        setNome(usuario.nome ?? '');
        setMatricula(usuario.matricula ?? '');
        setEmail(usuario.email ?? '');
        if (usuario.fotoPerfilUrl) setPreviewUrl(usuario.fotoPerfilUrl);
      })
      .catch(() => {
        setMensagem({ tipo: 'erro', texto: 'Não foi possível carregar seus dados.' });
      });
  }, []);

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const arquivo = e.target.files[0];
      if (arquivo.size > 1024 * 1024) {
        setMensagem({ tipo: 'erro', texto: 'A foto deve ter no máximo 1MB.' });
        return;
      }
      setFoto(arquivo);
      setPreviewUrl(URL.createObjectURL(arquivo));
      setMensagem(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setCarregando(true);
    setMensagem(null);

    try {
      await alunoService.atualizarMeuPerfil({
        nome,
        matricula,
        email,
        fotoPerfil: foto,
      });
      setMensagem({ tipo: 'sucesso', texto: 'Dados atualizados com sucesso!' });
    } catch (err: any) {
      const erroMsg = err.response?.data?.message || 'Erro ao atualizar os dados.';
      setMensagem({ tipo: 'erro', texto: erroMsg });
    } finally {
      setCarregando(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#fff' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1rem 1.25rem',
          borderBottom: '1px solid #f0f0f0'
        }}
      >
        <VerticalLogo height={28} width={130} />
        <IconButton edge="end">
          <MenuIcon sx={{ color: '#004d80' }} />
        </IconButton>
      </Box>

      <Box sx={{ maxWidth: '450px', margin: '0 auto', padding: '1.5rem' }}>
        <AppScreenHeader title="Editar Perfil" onBack={() => navigate(-1)} />

        {mensagem && (
          <Typography color={mensagem.tipo === 'sucesso' ? 'green' : 'error'} sx={{ mb: 2 }}>
            {mensagem.texto}
          </Typography>
        )}

        <form onSubmit={handleSubmit}>
          <Paper
            variant="outlined"
            sx={{
              border: '2px dashed #90caf9',
              borderRadius: '16px',
              padding: '1rem 1.25rem',
              backgroundColor: '#f5faff',
              mb: 3,
              display: 'flex',
              alignItems: 'center',
              gap: 2
            }}
          >
            <Avatar
              src={previewUrl || undefined}
              sx={{ width: 56, height: 56, bgcolor: '#e3f2fd', flexShrink: 0 }}
            >
              {!previewUrl && <CameraAltIcon color="primary" />}
            </Avatar>

            <Box sx={{ textAlign: 'left' }}>
              <Typography
                variant="body2"
                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#222', fontWeight: 700 }}
              >
                <CameraAltIcon fontSize="small" color="primary" /> Substituir foto de perfil
              </Typography>
              <label
                htmlFor="upload-foto"
                style={{
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  color: '#007bff',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  marginTop: '4px'
                }}
              >
                <CloudUploadIcon fontSize="small" /> Carregar nova foto
              </label>
              <input
                id="upload-foto"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={handleFotoChange}
              />
            </Box>
          </Paper>

          <CustomInput
            type="text"
            name="nome"
            icon={null}
            maxWidth="100%"
            question="Nome:"
            fullWidth
            placeholder="Ex: Rafael Silva Santos"
            value={nome}
            onChange={(e: any) => setNome(e.target.value)}
            required
            sx={{ mb: 2, mt: 0.5 }}
          />

          <CustomInput
            question="Matrícula:"
            fullWidth
            maxWidth="100%"
            placeholder="24159805"
            value={matricula}
            onChange={(e: any) => setMatricula(e.target.value)}
            required
            sx={{ mb: 2, mt: 0.5 }}
          />

          <CustomInput
            question="Email:"
            maxWidth="100%"
            fullWidth
            type="email"
            placeholder="nome@uefs.br"
            value={email}
            onChange={(e: any) => setEmail(e.target.value)}
            required
            sx={{ mb: 1, mt: 0.5 }}
          />

          <Typography variant="body2" sx={{ mb: 3, color: '#555' }}>
            Procurando por editar senha?{' '}
            <Link href="/recuperar-senha" underline="hover" sx={{ fontWeight: 700, color: '#007bff' }}>
              Recuperar
            </Link>
          </Typography>

          <Button
            type="submit"
            fullWidth
            variant="contained"
            color="primary"
            disabled={carregando}
            sx={{
              width: '100%',
              fontFamily: "'Poppins', sans-serif",
              borderRadius: '15px',
              padding: '0.85rem',
              fontWeight: 600,
              fontSize: '18px',
              textTransform: 'none',
              boxShadow: 'none',
              height: '56px',
              mt: 1,
            }}
          >
            {carregando ? 'A salvar...' : 'Salvar'}
          </Button>
        </form>
      </Box>
    </Box>
  );
};