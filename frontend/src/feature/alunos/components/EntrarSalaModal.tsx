import { useState } from 'react';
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
  onEntrarLink?: (link: string) => void;
}

/**
 * Modal reutilizável "Entrar em sala".
 * Permite que o aluno ingresse em uma turma via código de acesso ou via link compartilhado.
 */
export default function EntrarSalaModal({
  open,
  onClose,
  onEntrarCodigo,
  onEntrarLink,
}: EntrarSalaModalProps) {
  const [codigo, setCodigo] = useState('');
  const [link, setLink] = useState('');

  const handleEntrarCodigo = (cod: string) => {
    onEntrarCodigo?.(cod);
    setCodigo('');
    onClose();
  };

  const handleEntrarLink = (lnk: string) => {
    onEntrarLink?.(lnk);
    setLink('');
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
          borderRadius: '24px',
          p: { xs: 2.5, sm: 3 },
          backgroundColor: '#FFFFFF',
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
                color: '#056AB5',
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
                color: '#64748B',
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
                color: '#475569',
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

          {/* Seção Link */}
          <Stack spacing={1}>
            <Typography
              component="label"
              sx={{
                fontWeight: 700,
                fontSize: '0.75rem',
                letterSpacing: '0.6px',
                color: '#475569',
                textTransform: 'uppercase',
                fontFamily: 'Poppins, sans-serif',
              }}
            >
              LINK:
            </Typography>
            <SalaCodeInput
              placeholder="Insira aqui o link da turma"
              buttonText="Entrar"
              value={link}
              onChange={setLink}
              onSubmit={handleEntrarLink}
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
              borderColor: '#CBD5E1',
              color: '#334155',
              fontWeight: 600,
              fontSize: '0.9rem',
              textTransform: 'none',
              fontFamily: 'Poppins, sans-serif',
              '&:hover': {
                borderColor: '#94A3B8',
                backgroundColor: '#F8FAFC',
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
