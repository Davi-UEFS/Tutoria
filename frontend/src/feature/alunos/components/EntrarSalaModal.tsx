import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  Typography,
  Button,
  Stack,
  Box,
} from '@mui/material';
import SalaCodeInput from './SalaCodeInput';

export interface EntrarSalaModalProps {
  open: boolean;
  onClose: () => void;
  onEntrarCodigo?: (codigo: string) => void;
  initialCodigo?: string;
}

/**
 * Modal reutilizável "Entrar em sala".
 * Permite que o aluno ingresse em uma turma via código de acesso ou via link compartilhado.
 */
export default function EntrarSalaModal({
  open,
  onClose,
  onEntrarCodigo,
    initialCodigo = ''
}: EntrarSalaModalProps) {
  const [codigo, setCodigo] = useState('');
    useEffect(() => {
        setCodigo(initialCodigo);
    }, [initialCodigo]);

  const handleEntrarCodigo = (cod: string) => {
    onEntrarCodigo?.(cod);
    setCodigo('');
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{
        sx: {
          borderRadius: 4,
          p: { xs: 2.5, sm: 3 },
          backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.16)',
        },
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        <Stack spacing={3}>
          {/* Cabeçalho do modal */}
          <Box>
            <Typography
              variant="h6"
              component="h2"
              sx={{
                fontWeight: 800,
                color: 'var(--tutoria-link, #056AB5)',
                fontSize: '1.25rem',
                fontFamily: 'Poppins, sans-serif',
                lineHeight: 1.2,
                mb: 0.5,
              }}
            >
              Entrar em sala
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'var(--tutoria-texto-secundario, #64748B)',
                fontFamily: 'Poppins, sans-serif',
                fontSize: '0.85rem',
              }}
            >
              Encontre sua sala com um código ou link
            </Typography>
          </Box>

          {/* Seção Código */}
          <Stack spacing={1}>
            <Typography
              component="label"
              sx={{
                fontWeight: 700,
                fontSize: '0.75rem',
                letterSpacing: '0.6px',
                color: 'var(--tutoria-texto-secundario, #475569)',
                textTransform: 'uppercase',
                fontFamily: 'Poppins, sans-serif',
              }}
            >
              CÓDIGO:
            </Typography>
            <SalaCodeInput
              placeholder="Ex: AFF36B"
              buttonText="Entrar"
              value={codigo}
              onChange={setCodigo}
              onSubmit={handleEntrarCodigo}
            />
          </Stack>


          {/* Botão Cancelar */}
          <Button
            fullWidth
            variant="outlined"
            onClick={onClose}
            sx={{
              borderRadius: '24px',
              py: 1,
              borderColor: 'var(--tutoria-borda, #CBD5E1)',
              color: 'var(--tutoria-texto, #334155)',
              fontWeight: 600,
              fontSize: '0.9rem',
              textTransform: 'none',
              fontFamily: 'Poppins, sans-serif',
              '&:hover': {
                borderColor: 'var(--tutoria-borda-destaque, #94A3B8)',
                backgroundColor: 'var(--tutoria-superficie-sutil, #F8FAFC)',
              },
            }}
          >
            Cancelar
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
