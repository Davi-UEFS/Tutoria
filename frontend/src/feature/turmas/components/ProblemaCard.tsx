import React from 'react';
import { Box, Grid, IconButton, Paper, TextField, Typography } from '@mui/material';
import { textFieldSx } from './textFieldSx';

export interface Problema {
  id: number;
  nome: string;
  inicio: string;
  fim: string;
}

interface ProblemaCardProps {
  problema: Problema;
  podeRemover: boolean;
  onRemover: (id: number) => void;
  onAlterar: (id: number, campo: 'inicio' | 'fim', valor: string) => void;
}

export const ProblemaCard: React.FC<ProblemaCardProps> = ({
  problema,
  podeRemover,
  onRemover,
  onAlterar,
}) => (
  <Paper
    elevation={0}
    sx={{
      p: 2.5,
      mb: 2,
      bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)',
      borderRadius: 3,
      border: '1px solid var(--tutoria-borda, #EEF2F6)',
    }}
  >
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 1.5,
      }}
    >
      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--tutoria-texto, #1B2A4A)' }}>
        {problema.nome}
      </Typography>
      {podeRemover && (
        <IconButton
          size="small"
          aria-label="Remover problema"
          onClick={() => onRemover(problema.id)}
          sx={{ color: 'var(--tutoria-texto-secundario, #888)', fontSize: '18px' }}
        >
          ×
        </IconButton>
      )}
    </Box>

    <Grid container spacing={2}>
      <Grid size={{ xs: 12, sm: 6 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #888)' }}>
          DATA INÍCIO
        </Typography>
        <TextField
          type="date"
          fullWidth
          size="small"
          value={problema.inicio}
          onChange={(e) => onAlterar(problema.id, 'inicio', e.target.value)}
          sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-painel, #FFFFFF)' }]}
        />
      </Grid>

      <Grid size={{ xs: 12, sm: 6 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #888)' }}>
          DATA FIM
        </Typography>
        <TextField
          type="date"
          fullWidth
          size="small"
          value={problema.fim}
          onChange={(e) => onAlterar(problema.id, 'fim', e.target.value)}
          sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-painel, #FFFFFF)' }]}
        />
      </Grid>
    </Grid>
  </Paper>
);
