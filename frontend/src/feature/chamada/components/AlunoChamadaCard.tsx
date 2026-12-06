import React, { useState } from 'react';
import {
  Paper,
  Box,
  Avatar,
  Typography,
  Chip,
  Button,
  Menu,
  MenuItem,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import CheckIcon from '@mui/icons-material/Check';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { TagsAluno } from './TagsAluno';
export interface AlunoChamada {
  inscricaoAtiva: boolean;
  id: string;
  participacaoId?: string | null;
  nome: string;
  fotoUrl?: string;
  presente: boolean;
  faltaJustificada: boolean;
  cargo: string;
  papelId: string | null;
  tags: string[];
}

export interface CargoDisponivel {
  id: string | null;
  nome: string;
}

interface AlunoChamadaCardProps {
  aluno: AlunoChamada;
  cargosDisponiveis: CargoDisponivel[];
  papeisIndisponiveis: string[];
  onUpdateAluno: (alunoAtualizado: AlunoChamada) => void;
  bloqueado?: boolean;
}

export const AlunoChamadaCard: React.FC<AlunoChamadaCardProps> = ({
  aluno,
  cargosDisponiveis,
  papeisIndisponiveis,
  onUpdateAluno,
  bloqueado = false,
}) => {
  // Estado do Menu de Cargos
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const alunoSaiuDaTurma = aluno.inscricaoAtiva === false;
  const somenteLeitura = bloqueado || alunoSaiuDaTurma;
  const podeAlterarCargo = aluno.presente && !somenteLeitura;

  const handleTogglePresenca = () => {
    const novoPresente = !aluno.presente;
    onUpdateAluno({
      ...aluno,
      presente: novoPresente,
      faltaJustificada: novoPresente ? false : aluno.faltaJustificada,
      cargo: !novoPresente ? 'Nenhum' : aluno.cargo,
      papelId: !novoPresente ? null : aluno.papelId,
    });
  };

  const handleSelectCargo = (cargo: CargoDisponivel) => {
    onUpdateAluno({
      ...aluno,
      cargo: cargo.nome,
      papelId: cargo.id,
      presente: cargo.id !== null ? true : aluno.presente,
      faltaJustificada: cargo.id !== null ? false : aluno.faltaJustificada,
    });
    setAnchorEl(null);
  };

  const handleToggleJustificativa = (checked: boolean) => {
    if (aluno.presente) return;

    onUpdateAluno({
      ...aluno,
      faltaJustificada: checked,
    });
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
        border: aluno.presente ? '1px solid var(--tutoria-borda, #E0E0E0)' : '1px solid var(--tutoria-borda, #E2E8F0)',
        mb: 2,
        backgroundColor: aluno.presente ? 'var(--tutoria-painel, #FFFFFF)' : 'var(--tutoria-superficie-sutil, #F8FAFC)',
        opacity: aluno.presente || somenteLeitura ? 1 : 0.72,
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
                color: aluno.presente ? 'var(--tutoria-texto, #1B2A4A)' : 'var(--tutoria-texto-secundario, #64748B)',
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
                if (podeAlterarCargo) {
                  setAnchorEl(e.currentTarget);
                }
              }}
              title={
                alunoSaiuDaTurma
                  ? 'Não é possível editar o cargo porque este aluno já saiu da turma'
                  : bloqueado
                    ? 'Não é possível editar o cargo porque a turma está inativa'
                  : !aluno.presente
                    ? 'Não é possível atribuir cargo para um aluno ausente'
                    : 'Clique para alterar o cargo'
              }
              sx={{
                cursor: podeAlterarCargo ? 'pointer' : 'default',
                userSelect: 'none',
                opacity: aluno.presente ? 1 : 0.6,
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                Cargo: <strong>{aluno.cargo}</strong>
              </Typography>
              {podeAlterarCargo && (
                <KeyboardArrowDownIcon fontSize="small" sx={{ color: 'var(--tutoria-texto-secundario, #888)' }} />
              )}
            </Box>

            {/* Menu de Seleção de Cargo */}
            <Menu
              anchorEl={anchorEl}
              open={openMenu && podeAlterarCargo}
              onClose={() => setAnchorEl(null)}
              PaperProps={{
                elevation: 3,
                sx: { borderRadius: 3, minWidth: 180, mt: 0.5 },
              }}
            >
              {cargosDisponiveis.map((cargoOption) => (
                <MenuItem
                  key={cargoOption.id ?? 'nenhum'}
                  onClick={() => handleSelectCargo(cargoOption)}
                  disabled={
                    cargoOption.id !== null &&
                    papeisIndisponiveis.includes(cargoOption.id) &&
                    aluno.papelId !== cargoOption.id
                  }
                  sx={{
                    display: 'flex',
                    justify: 'space-between',
                    fontSize: '14px',
                    fontWeight: aluno.papelId === cargoOption.id ? 700 : 400,
                  }}
                >
                  {cargoOption.nome}
                  {aluno.papelId === cargoOption.id && (
                    <CheckIcon fontSize="small" sx={{ color: 'var(--tutoria-texto, #1B2A4A)' }} />
                  )}
                </MenuItem>
              ))}
            </Menu>
          </Box>
        </Box>

        {/* Badge / Toggle de Presença */}
        <Button
          type="button"
          size="small"
          variant="contained"
          aria-pressed={aluno.presente}
          disabled={somenteLeitura}
          onClick={handleTogglePresenca}
          sx={{
            minWidth: 96,
            minHeight: 36,
            backgroundColor: aluno.presente ? 'var(--tutoria-fundo-sucesso, #DCFCE7)' : 'var(--tutoria-fundo-erro, #FEE2E2)',
            color: aluno.presente ? 'var(--tutoria-texto-sucesso, #15803D)' : 'var(--tutoria-texto-erro, #B91C1C)',
            fontWeight: 700,
            fontSize: '12px',
            borderRadius: '8px',
            px: 1.5,
            boxShadow: 'none',
            '&:hover': {
              backgroundColor: aluno.presente ? 'var(--tutoria-fundo-sucesso, #DCFCE7)' : 'var(--tutoria-fundo-erro, #FEE2E2)',
              filter: 'brightness(0.96)',
              boxShadow: 'none',
            },
            '&.Mui-disabled': bloqueado && !alunoSaiuDaTurma ? {
              color: 'var(--tutoria-texto-secundario, #64748B)',
              backgroundColor: 'var(--tutoria-superficie-sutil, #F1F5F9)',
              opacity: 1,
            } : {
              color: aluno.presente ? 'var(--tutoria-texto-sucesso, #15803D)' : 'var(--tutoria-texto-erro, #B91C1C)',
              opacity: 0.65,
            },
          }}
        >
          {
            aluno.presente
              ? 'Presente'
              : aluno.faltaJustificada
                ? 'Ausente (justificada)'
                : 'Ausente'
          }
        </Button>
      </Box>
      {alunoSaiuDaTurma && (
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75, mt: 1.5, color: 'text.secondary' }}>
          <LockOutlinedIcon fontSize="small" />
          <Typography variant="body2">
            Este aluno já saiu da turma. Presença, justificativa de falta e cargo não podem ser editados.
          </Typography>
        </Box>
      )}
      {bloqueado && !alunoSaiuDaTurma && (
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75, mt: 1.5, color: 'text.secondary' }}>
          <LockOutlinedIcon fontSize="small" />
          <Typography variant="body2">
            A turma está inativa. Presença, justificativa de falta e cargo estão bloqueados.
          </Typography>
        </Box>
      )}
      {/* Checkbox de Falta Justificada */}
      <FormControlLabel
        control={
          <Checkbox
            size="small"
            checked={aluno.faltaJustificada}
            disabled={aluno.presente || somenteLeitura}
            inputProps={{
              'aria-label': 'Marcar falta como justificada',
            }}
            onChange={(event) =>
              handleToggleJustificativa(event.target.checked)
            }
          />
        }
        label="Falta justificada"
        sx={{
          mt: 1,
          mb: -1,
          '& .MuiFormControlLabel-label': {
            fontSize: '12px',
          },
        }}
      />
      {/* Observações anteriores, registradas pelo fluxo antigo */}
      {aluno.tags.length > 0 && (
        <Box mt={2}>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', mb: 1 }}
          >
            Observações anteriores
          </Typography>

          <Box display="flex" flexWrap="wrap" gap={1}>
            {aluno.tags.map((tag, indice) => (
              <Chip
                key={`${tag}-${indice}`}
                label={tag}
                size="small"
                onDelete={
                  aluno.presente && !somenteLeitura
                    ? () => handleRemoveTag(tag)
                    : undefined
                }
                sx={{
                  backgroundColor: 'var(--tutoria-fundo-info, #E8F1F8)',
                  color: 'var(--tutoria-link, #0066B3)',
                  fontSize: 12,
                  maxWidth: '100%',
                }}
              />
            ))}
          </Box>
        </Box>
      )}

      <TagsAluno
        key={`${aluno.id}-${aluno.participacaoId ?? 'pendente'}`}
        participacaoId={aluno.participacaoId}
        nome={aluno.nome}
        fotoUrl={aluno.fotoUrl}
        presente={aluno.presente}
        disabled={somenteLeitura}
      />
    </Paper>
  );
};
