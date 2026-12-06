import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Box, Typography, Avatar, Stack } from '@mui/material';
import PhotoCameraOutlinedIcon from '@mui/icons-material/PhotoCameraOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';

const DEFAULT_ACCEPTED_TYPES = ['image/png', 'image/jpeg'];

type AppPhotoUploadProps = {
  value?: File | null;
  onChange?: (file: File) => void;
  required?: boolean;
  maxSizeMB?: number;
  acceptedTypes?: string[];
  helperText?: string;
  compact?: boolean;
};

/**
 * Campo de upload de fotografia de perfil (usado no cadastro do aluno).
 *
 * Estados:
 * - vazio: mostra o ícone de câmera e o link "Escolher foto" (design do Figma)
 * - selecionado: mostra a miniatura da foto e um link "Trocar foto"
 * - erro: borda fica vermelha e a mensagem de erro aparece abaixo da caixa
 *
 * Exemplo:
 * <AppPhotoUpload
 *   value={foto}
 *   onChange={(file) => setFoto(file)}
 *   required
 * />
 */
export default function AppPhotoUpload({
  value,
  onChange,
  required = false,
  maxSizeMB = 1,
  acceptedTypes = DEFAULT_ACCEPTED_TYPES,
  helperText = 'Uma fotografia clara ajuda o grupo a reconhecer você com naturalidade na sala.',
  compact = false,
}: AppPhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const previewUrl = value ? URL.createObjectURL(value) : null;

  const validateAndSet = (file?: File) => {
    if (!file) return;

    if (!acceptedTypes.includes(file.type)) {
      setError('Formato inválido. Envie uma imagem PNG ou JPG.');
      return;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`Arquivo muito grande. O limite é ${maxSizeMB} MB.`);
      return;
    }

    setError('');
    onChange?.(file);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    validateAndSet(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    validateAndSet(e.dataTransfer.files?.[0]);
  };

  return (
    <Box>
      <Box
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: 0.5,
          py: compact ? 1.5 : 3,
          px: 2,
          borderRadius: 2,
          border: '2px dashed',
          borderColor: error ? 'error.main' : isDragOver ? 'primary.main' : '#38BDF8',
          backgroundColor: error ? 'error.lighter' : 'var(--tutoria-fundo-info, #F3F9FF)',
          cursor: 'pointer',
          transition: 'border-color 0.2s ease, background-color 0.2s ease',
          '&:hover': {
            borderColor: error ? 'error.main' : 'primary.main',
          },
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptedTypes.join(',')}
          hidden
          onChange={handleInputChange}
        />

        {value ? (
          <>
            <Avatar src={previewUrl ?? undefined} sx={{ width: 56, height: 56, mb: 0.5 }} />
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {value.name}
            </Typography>
            <Stack
              direction="row"
              spacing={0.5}
              sx={{ alignItems: 'center', color: 'primary.main', fontWeight: 600 }}
            >
              <FileUploadOutlinedIcon fontSize="small" />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Trocar foto
              </Typography>
            </Stack>
          </>
        ) : (
          <>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 36,
                  height: 28,
                  borderRadius: '50%',
                  backgroundColor: 'var(--tutoria-fundo-info, #F0F9FF)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--tutoria-fundo-info, #E0F2FE)', borderRadius: '30%', width: 30, height: 30 }}>
                    <PhotoCameraOutlinedIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                </Box>
              </Box>
              <Typography sx={{ fontWeight: 700 }}>
                Carregar fotografia de perfil
              </Typography>
            </Stack>

            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, fontSize: compact ? 11 : undefined }}>
              {required ? 'Obrigatória' : 'Opcional'} para o carômetro
              {' • '}
              {acceptedTypes.map((t) => t.split('/')[1].toUpperCase()).join(' ou ')} até{' '}
              {maxSizeMB} MB
            </Typography>

            <Stack
              direction="row"
              spacing={0.5}
              sx={{ color: 'primary.main', mt: 0.5, alignItems: 'center' }}
            >
              <FileUploadOutlinedIcon fontSize="small" />
              <Typography variant="body2" sx={{ fontWeight: 600, fontSize: compact ? 12 : undefined }}>
                Escolher foto
              </Typography>
            </Stack>
          </>
        )}
      </Box>

      <Typography
        variant="body2"
        sx={{
          color: error ? 'error.main' : 'var(--tutoria-texto-secundario, #9E9E9E)',
          opacity: 1,
          mt: compact ? 0.5 : 1,
          fontFamily: '"Poppins", sans-serif',
          fontSize: compact ? 11 : 15,
        }}

      >
        {error || helperText}
      </Typography>
    </Box>
  );
}