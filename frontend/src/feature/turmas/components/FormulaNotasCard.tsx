import React from 'react';
import { Box, Divider, MenuItem, TextField, Typography } from '@mui/material';
import { textFieldSx } from './textFieldSx';

export interface CriterioOption {
  id: string;
  nome: string;
  pesoPadrao: number;
  descricao: string;
}

export interface ModeloOption {
  id: string;
  nome: string;
  codigoDisciplina: string;
  criterios: CriterioOption[];
}

export type PesoKey = 'assiduidade' | 'discussao' | 'contribuicao' | 'progresso';
export type Pesos = Record<string, number>; // Alterado para aceitar chaves dinâmicas baseadas nos critérios

interface FormulaNotasCardProps {
  modeloBase: string; 
  pesos: Pesos;
  modelosDisponiveis: ModeloOption[];
  onModeloBaseChange: (modeloId: string, modeloSelecionado?: ModeloOption) => void;
  onPesoChange: (chave: string, valor: number) => void;
}

const pesosFixosPadrao: Array<{ label: string; key: PesoKey }> = [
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
  // Encontra o modelo atualmente selecionado
  const modeloAtual = modelosDisponiveis.find((m) => m.id === modeloBase);

  const somaPesos = Object.values(pesos).reduce((soma, peso) => soma + Number(peso || 0), 0);

  const handleSelectChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idSelecionado = e.target.value;
    const encontrado = modelosDisponiveis.find((m) => m.id === idSelecionado);
    onModeloBaseChange(idSelecionado, encontrado);
  };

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
          onChange={handleSelectChange}
          sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
        >
          <MenuItem value="">
            <em>Nenhum (Modelo Personalizado)</em>
          </MenuItem>
          {modelosDisponiveis.map((modelo) => (
            <MenuItem key={modelo.id} value={modelo.id}>
              {modelo.nome} ({modelo.codigoDisciplina})
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {/* Renderização Dinâmica: Se houver modelo, exibe os critérios dele. Senão, exibe os pesos fixos padrão. */}
      {modeloAtual && modeloAtual.criterios && modeloAtual.criterios.length > 0 ? (
        modeloAtual.criterios.map((criterio) => (
          <Box
            key={criterio.id}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              py: 1.5,
              borderBottom: '1px solid #F0F0F0',
            }}
          >
            <Box sx={{ maxWidth: '70%' }}>
              <Typography variant="body1" sx={{ fontWeight: 600, color: '#1B2A4A' }}>
                {criterio.nome}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {criterio.descricao}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TextField
                size="small"
                type="number"
                value={pesos[criterio.id] ?? criterio.pesoPadrao}
                onChange={(e) => onPesoChange(criterio.id, Number(e.target.value))}
                sx={[textFieldSx, { width: '70px', bgcolor: '#F7FAFC' }]}
              />
              <Typography variant="body2" color="text.secondary">
                %
              </Typography>
            </Box>
          </Box>
        ))
      ) : (
        pesosFixosPadrao.map((item) => (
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
                value={pesos[item.key] ?? 0}
                onChange={(e) => onPesoChange(item.key, Number(e.target.value))}
                sx={[textFieldSx, { width: '70px', bgcolor: '#F7FAFC' }]}
              />
              <Typography variant="body2" color="text.secondary">
                %
              </Typography>
            </Box>
          </Box>
        ))
      )}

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