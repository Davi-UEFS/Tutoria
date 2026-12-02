
import React, { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  Avatar,
  Link,
} from '@mui/material';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { useNavigate } from 'react-router-dom';

import CustomInput from '../../../shared/components/CustomInput';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';

import { useBuscarMeuPerfil } from '../../../shared/hooks/query/useBuscarMeuPerfil';
import { useAtualizarMeuPerfil } from '../../../shared/hooks/update/useAtualizarMeuPerfil';

export const EditarAluno: React.FC = () => {
  const navigate = useNavigate();

  const {
    data: usuario,
    isLoading: carregandoPerfil,
    isError: erroCarregamento,
  } = useBuscarMeuPerfil();

  const atualizarPerfil = useAtualizarMeuPerfil();

  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [email, setEmail] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [mensagem, setMensagem] = useState<{
    tipo: 'sucesso' | 'erro';
    texto: string;
  } | null>(null);

  // Preenche o formulário quando os dados da query estiverem disponíveis.
  useEffect(() => {
    if (!usuario) return;

    setNome(usuario.nome ?? '');
    setMatricula(usuario.matricula ?? '');
    setEmail(usuario.email ?? '');
    setPreviewUrl(usuario.fotoPerfilUrl ?? null);
  }, [usuario]);

  // Libera URLs temporárias criadas para a pré-visualização das fotos.
  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (erroCarregamento) {
      setMensagem({
        tipo: 'erro',
        texto: 'Não foi possível carregar seus dados.',
      });
    }
  }, [erroCarregamento]);

  const handleFotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];

    if (!arquivo) return;

    if (arquivo.size > 1024 * 1024) {
      setMensagem({
        tipo: 'erro',
        texto: 'A foto deve ter no máximo 1MB.',
      });
      e.target.value = '';
      return;
    }

    setFoto(arquivo);
    setPreviewUrl(URL.createObjectURL(arquivo));
    setMensagem(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setMensagem(null);

    try {
      await atualizarPerfil.mutateAsync({
        nome,
        matricula,
        email,
        fotoPerfil: foto,
      });

      // Mantém os dados locais que não fazem parte da resposta do perfil,
      // especialmente o papel utilizado pelo sistema.
      const rawUser = localStorage.getItem('@user');

      if (rawUser) {
        const usuarioAtualizado = JSON.parse(rawUser);

        localStorage.setItem(
          '@user',
          JSON.stringify({
            ...usuarioAtualizado,
            nome,
            email,
            matricula,
          }),
        );
      }

      setMensagem({
        tipo: 'sucesso',
        texto: 'Dados atualizados com sucesso!',
      });

      navigate('/perfil');
    } catch (err: any) {
      const erroMsg =
        err.response?.data?.message || 'Erro ao atualizar os dados.';

      setMensagem({
        tipo: 'erro',
        texto: erroMsg,
      });
    }
  };

  const carregando = carregandoPerfil || atualizarPerfil.isPending;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100%',
        backgroundColor: 'var(--tutoria-superficie-sutil, #F8FAFC)',
        py: { xs: 2, md: 4 },
        px: { xs: 2, sm: 3 },
      }}
    >
      <Box sx={{ width: '100%', maxWidth: '900px', mx: 'auto' }}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 4 },
            borderRadius: 4,
            border: '1px solid var(--tutoria-borda, #E0E0E0)',
            backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)',
          }}
        >
          <AppScreenHeader
            title="Editar Perfil"
            onBack={() => navigate(-1)}
          />

          {mensagem && (
            <Typography
              color={mensagem.tipo === 'sucesso' ? 'green' : 'error'}
              sx={{ mb: 2 }}
            >
              {mensagem.texto}
            </Typography>
          )}

          {carregandoPerfil ? (
            <Typography sx={{ py: 3, textAlign: 'center' }}>
              Carregando seus dados...
            </Typography>
          ) : (
            <form onSubmit={handleSubmit}>
              <Paper
                variant="outlined"
                sx={{
                  border: '2px dashed var(--tutoria-borda-destaque, #90caf9)',
                  borderRadius: '16px',
                  padding: '1rem 1.25rem',
                  backgroundColor: 'var(--tutoria-superficie-sutil, #f5faff)',
                  mb: 3,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Avatar
                  src={previewUrl || undefined}
                  sx={{
                    width: 56,
                    height: 56,
                    bgcolor: 'var(--tutoria-fundo-info, #e3f2fd)',
                    flexShrink: 0,
                  }}
                >
                  {!previewUrl && <CameraAltIcon color="primary" />}
                </Avatar>

                <Box sx={{ textAlign: 'left' }}>
                  <Typography
                    variant="body2"
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.5,
                      color: 'var(--tutoria-texto, #222)',
                      fontWeight: 700,
                    }}
                  >
                    <CameraAltIcon fontSize="small" color="primary" />
                    Substituir foto de perfil
                  </Typography>

                  <label
                    htmlFor="upload-foto"
                    style={{
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      color: 'var(--tutoria-link, #007bff)',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      marginTop: '4px',
                    }}
                  >
                    <CloudUploadIcon fontSize="small" />
                    Carregar nova foto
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

              <Typography variant="body2" sx={{ mb: 3, color: 'var(--tutoria-texto-secundario, #555)' }}>
                Procurando por editar senha?{' '}
                <Link
                  href="/recuperar-senha"
                  underline="hover"
                  sx={{ fontWeight: 700, color: 'var(--tutoria-link, #007bff)' }}
                >
                  Recuperar
                </Link>
              </Typography>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                color="primary"
                disabled={carregando || !usuario}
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
                  backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                  color: '#FFFFFF',
                  '&:hover': {
                    backgroundColor: 'var(--tutoria-botao-primario-hover, #005290)',
                  },
                }}
              >
                {atualizarPerfil.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </form>
          )}
        </Paper>
      </Box>
    </Box>
  );
};
