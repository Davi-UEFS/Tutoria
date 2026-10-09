import React from 'react';
import { Box, Divider, MenuItem, TextField, Typography } from '@mui/material';
import { textFieldSx } from './textFieldSx';

export type PesoKey = 'assiduidade' | 'discussao' | 'contribuicao' | 'progresso';
export type Pesos = Record<PesoKey, number>;

export interface ModeloOption {
  id: string;
  nome: string;
}

interface FormulaNotasCardProps {
  modeloBase: string; // Vai armazenar o UUID do modelo selecionado
  pesos: Pesos;
  modelosDisponiveis: ModeloOption[]; // <--- Nova prop com a lista da API
  onModeloBaseChange: (modeloBase: string) => void;
  onPesoChange: (chave: PesoKey, valor: number) => void;
}

const pesosLabels: Array<{ label: string; key: PesoKey }> = [
  { label: 'Assiduidade', key: 'assiduidade' },
  { label: 'Discussão', key: 'discussao' },
  { label: 'Contribuição', key: 'contribuicao' },
  { label: 'Progresso', key: 'progresso' },
];

export const FormulaNotasCard: React.FC<FormulaNotasCardProps> = ({
  modeloBase,
  pesos,
  modelosDisponiveis,
  onModeloBaseChange,
  onPesoChange,
}) => {
  const somaPesos = Object.values(pesos).reduce((soma, peso) => soma + Number(peso), 0);

  return (
    <>
      <Box sx={{ mb: 3 }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: '#666' }}>
          MODELO BASE
        </Typography>
        <TextField
          select
          fullWidth
          size="small"
          value={modeloBase}
          onChange={(e) => onModeloBaseChange(e.target.value)}
          sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
        >
          <MenuItem value="">
            <em>Nenhum (Modelo Personalizado)</em>
          </MenuItem>
          {modelosDisponiveis.map((modelo) => (
            <MenuItem key={modelo.id} value={modelo.id}>
              {modelo.nome}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {pesosLabels.map((item) => (
        <Box
          key={item.key}
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            py: 1,
          }}
        >
          <Typography variant="body1" sx={{ fontWeight: 600, color: '#1B2A4A' }}>
            {item.label}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <TextField
              size="small"
              type="number"
              value={pesos[item.key]}
              onChange={(e) => onPesoChange(item.key, Number(e.target.value))}
              sx={[textFieldSx, { width: '70px', bgcolor: '#F7FAFC' }]}
            />
            <Typography variant="body2" color="text.secondary">
              %
            </Typography>
          </Box>
        </Box>
      ))}

      <Divider sx={{ my: 2 }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" sx={{ fontWeight: 700, color: '#666' }}>
          Soma dos pesos
        </Typography>
        <Box
          sx={{
            bgcolor: somaPesos === 100 ? '#DCFCE7' : '#FEE2E2',
            color: somaPesos === 100 ? '#15803D' : '#B91C1C',
            fontWeight: 800,
            px: 1.5,
            py: 0.5,
            borderRadius: 2,
            fontSize: '14px',
          }}
        >
          {somaPesos}%
        </Box>
      </Box>
    </>
  );
};