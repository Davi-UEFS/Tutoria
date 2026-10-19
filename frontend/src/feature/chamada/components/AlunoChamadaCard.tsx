import React, { useState } from 'react';
import {
  Paper,
  Box,
  Avatar,
  Typography,
  Chip,
  Button,
  Checkbox,
  FormControlLabel,
  Menu,
  MenuItem,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import CheckIcon from '@mui/icons-material/Check';
import AddIcon from '@mui/icons-material/Add';

export interface AlunoChamada {
  id: string;
  nome: string;
  fotoUrl?: string;
  presente: boolean;
  faltaJustificada: boolean;
  cargo: 'Nenhum' | 'Coordenador(a)' | 'Sec. de Quadro' | 'Sec. de Mesa';
  tags: string[];
}

interface AlunoChamadaCardProps {
  aluno: AlunoChamada;
  cargosIndisponiveis: AlunoChamada['cargo'][];
  onUpdateAluno: (alunoAtualizado: AlunoChamada) => void;
}

const CARGOS_DISPONIVEIS = [
  'Nenhum',
  'Coordenador(a)',
  'Sec. de Quadro',
  'Sec. de Mesa',
] as const;

export const AlunoChamadaCard: React.FC<AlunoChamadaCardProps> = ({
  aluno,
  cargosIndisponiveis,
  onUpdateAluno,
}) => {
  // Estado do Menu de Cargos
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);

  // Estado do Dialog de Adicionar Tag
  const [dialogOpen, setDialogOpen] = useState(false);
  const [novaTag, setNovaTag] = useState('');

  const handleTogglePresenca = () => {
    const novoPresente = !aluno.presente;
    onUpdateAluno({
      ...aluno,
      presente: novoPresente,
      faltaJustificada: novoPresente ? false : aluno.faltaJustificada,
      cargo: !novoPresente ? 'Nenhum' : aluno.cargo,
    });
  };

  const handleSelectCargo = (cargo: AlunoChamada['cargo']) => {
    onUpdateAluno({
      ...aluno,
      cargo,
      presente: cargo !== 'Nenhum' ? true : aluno.presente,
      faltaJustificada: cargo !== 'Nenhum' ? false : aluno.faltaJustificada,
    });
    setAnchorEl(null);
  };

  const handleAddTag = () => {
    if (novaTag.trim()) {
      onUpdateAluno({
        ...aluno,
        tags: [...aluno.tags, novaTag.trim()],
      });
      setNovaTag('');
      setDialogOpen(false);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    onUpdateAluno({
      ...aluno,
      tags: aluno.tags.filter((t) => t !== tagToRemove),
    });
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        borderRadius: 3,
        border: aluno.presente ? '1px solid #E0E0E0' : '1px solid #E2E8F0',
        mb: 2,
        backgroundColor: aluno.presente ? '#FFFFFF' : '#F8FAFC',
        opacity: aluno.presente ? 1 : 0.72,
        transition: 'all 0.2s ease-in-out',
      }}
    >
      {/* Linha Superior: Foto, Nome, Cargo e Badge Presença */}
      <Box display="flex" justifyContent="space-between" alignItems="flex-start">
        <Box display="flex" gap={2} alignItems="center">
          <Avatar
            src={aluno.fotoUrl}
            alt={aluno.nome}
            sx={{
              width: 52,
              height: 52,
              filter: aluno.presente ? 'none' : 'grayscale(70%)',
              transition: 'filter 0.2s ease-in-out',
            }}
          />
          <Box>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                color: aluno.presente ? '#1B2A4A' : '#64748B',
              }}
            >
              {aluno.nome}
            </Typography>

            {/* Dropdown de Cargo (Desabilitado quando ausente) */}
            <Box
              display="flex"
              alignItems="center"
              gap={0.5}
              onClick={(e) => {
                if (aluno.presente) {
                  setAnchorEl(e.currentTarget);
                }
              }}
              title={
                !aluno.presente
                  ? 'Não é possível atribuir cargo para um aluno ausente'
                  : 'Clique para alterar o cargo'
              }
              sx={{
                cursor: aluno.presente ? 'pointer' : 'not-allowed',
                userSelect: 'none',
                opacity: aluno.presente ? 1 : 0.6,
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                Cargo: <strong>{aluno.cargo}</strong>
              </Typography>
              {aluno.presente && (
                <KeyboardArrowDownIcon fontSize="small" sx={{ color: '#888' }} />
              )}
            </Box>

            {/* Menu de Seleção de Cargo */}
            <Menu
              anchorEl={anchorEl}
              open={openMenu && aluno.presente}
              onClose={() => setAnchorEl(null)}
              PaperProps={{
                elevation: 3,
                sx: { borderRadius: 3, minWidth: 180, mt: 0.5 },
              }}
            >
              {CARGOS_DISPONIVEIS.map((cargoOption) => (
                <MenuItem
                  key={cargoOption}
                  onClick={() => handleSelectCargo(cargoOption)}
                  disabled={
                    cargoOption !== 'Nenhum' &&
                    cargosIndisponiveis.includes(cargoOption) &&
                    aluno.cargo !== cargoOption
                  }
                  sx={{
                    display: 'flex',
                    justify: 'space-between',
                    fontSize: '14px',
                    fontWeight: aluno.cargo === cargoOption ? 700 : 400,
                  }}
                >
                  {cargoOption}
                  {aluno.cargo === cargoOption && (
                    <CheckIcon fontSize="small" sx={{ color: '#1B2A4A' }} />
                  )}
                </MenuItem>
              ))}
            </Menu>
          </Box>
        </Box>

        {/* Badge / Toggle de Presença */}
        <Chip
          label={
            aluno.presente
              ? 'Presente'
              : aluno.faltaJustificada
                ? 'Ausente (justificada)'
                : 'Ausente'
          }
          onClick={handleTogglePresenca}
          sx={{
            backgroundColor: aluno.presente ? '#DCFCE7' : '#FEE2E2',
            color: aluno.presente ? '#15803D' : '#B91C1C',
            fontWeight: 700,
            fontSize: '12px',
            borderRadius: '8px',
            cursor: 'pointer',
            px: 1,
          }}
        />
      </Box>

      <FormControlLabel
        control={
          <Checkbox
            size="small"
            checked={aluno.faltaJustificada}
            disabled={aluno.presente}
            inputProps={{ 'aria-label': 'Marcar falta como justificada' }}
            onChange={(event) =>
              onUpdateAluno({ ...aluno, faltaJustificada: event.target.checked })
            }
          />
        }
        label="Falta justificada"
        sx={{ mt: 1, mb: -1, '& .MuiFormControlLabel-label': { fontSize: '12px' } }}
      />

      {/* Linha Inferior: Listagem de Tags e Botão Adicionar */}
      <Box display="flex" flexWrap="wrap" gap={1} alignItems="center" mt={2}>
        {aluno.tags.map((tag) => (
          <Chip
            key={tag}
            label={tag}
            onDelete={() => handleRemoveTag(tag)}
            size="small"
            sx={{
              backgroundColor: '#E8F1F8',
              color: '#0066B3',
              fontWeight: 600,
              fontSize: '12px',
              borderRadius: '6px',
            }}
          />
        ))}

        <Button
          size="small"
          startIcon={<AddIcon fontSize="small" />}
          onClick={() => {
            if (aluno.presente) {
              setDialogOpen(true);
            }
          }}
          disabled={!aluno.presente}
          title={
            !aluno.presente
              ? 'Não é possível adicionar tags para um aluno ausente'
              : 'Adicionar nova tag'
          }
          sx={{
            borderStyle: 'dashed',
            borderWidth: '1px',
            borderColor: aluno.presente ? '#0066B3' : '#CBD5E1',
            color: aluno.presente ? '#0066B3' : '#94A3B8',
            textTransform: 'none',
            fontSize: '12px',
            fontWeight: 600,
            borderRadius: '6px',
            py: 0.2,
            px: 1,
            cursor: aluno.presente ? 'pointer' : 'not-allowed',
            '&.Mui-disabled': {
              borderColor: '#CBD5E1',
              color: '#94A3B8',
            },
          }}
        >
          Adicionar tag
        </Button>
      </Box>

      {/* Modal para Adicionar Tag */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)}>
        <DialogTitle sx={{ fontSize: '16px', fontWeight: 700 }}>
          Adicionar tag/observação
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            size="small"
            placeholder="Ex: Usou celular, Conversa paralela"
            value={novaTag}
            onChange={(e) => setNovaTag(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleAddTag} disabled={!novaTag.trim()}>
            Adicionar
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};