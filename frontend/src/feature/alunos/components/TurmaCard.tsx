import { Box, Card, CardContent, Typography, Button, Stack } from '@mui/material';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import StatusBadge from '../../../shared/components/StatusBadge';
import type { Turma } from '../types';

export interface TurmaCardProps {
  turma: Turma;
  onVerSala?: (turma: Turma) => void;
}

/**
 * Card reutilizável de turma do aluno.
 * Apresenta disciplina, tutor, problema atual, status e botão de acesso à sala.
 */
export default function TurmaCard({ turma, onVerSala }: TurmaCardProps) {
  const isAtivo = turma.status === 'ativo';
  const rotulos = {
    ativo: 'Ativa',
    finalizado: 'Encerrada',
    expulso: 'Expulso',
    saiu: 'Você saiu',
  };

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '20px',
        border: '1px solid var(--tutoria-borda, #E2E8F0)',
        backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 24px rgba(5, 106, 181, 0.08)',
          borderColor: 'var(--tutoria-borda, #CBD5E1)',
        },
      }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 }, '&:last-child': { pb: { xs: 2.5, sm: 3 } } }}>
        <Stack spacing={2.2}>
          {/* Cabeçalho do Card: Ícone + Título e Status */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <LayersOutlinedIcon
                sx={{
                  color: 'var(--tutoria-texto-secundario, #64748B)',
                  fontSize: 26,
                  flexShrink: 0,
                }}
              />
              <Typography
                variant="subtitle1"
                component="h2"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: '0.9rem', sm: '1rem' },
                  color: 'var(--tutoria-texto, #1E293B)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.3px',
                  fontFamily: 'Poppins, sans-serif',
                  lineHeight: 1.3,
                }}
              >
                {turma.nome}
              </Typography>
            </Box>

            <StatusBadge
              status={isAtivo ? 'ativo' : 'finalizado'}
              label={rotulos[turma.status]}
            />
          </Box>

          {/* Informações: Tutor e Problema */}
          <Stack spacing={1} sx={{ pl: 0.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <PersonOutlineRoundedIcon
                sx={{ color: 'var(--tutoria-texto-secundario, #718096)', fontSize: 20, flexShrink: 0 }}
              />
              <Typography
                variant="body2"
                sx={{
                  color: 'var(--tutoria-texto-secundario, #475569)',
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '0.88rem',
                }}
              >
                <Box component="span" sx={{ color: 'var(--tutoria-texto-secundario, #64748B)' }}>
                  Tutor:{' '}
                </Box>
                <Box component="span" sx={{ fontWeight: 600, color: 'var(--tutoria-texto, #1E293B)' }}>
                  {turma.tutor}
                </Box>
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <AssignmentOutlinedIcon
                sx={{ color: 'var(--tutoria-texto-secundario, #718096)', fontSize: 20, flexShrink: 0 }}
              />
              <Typography
                variant="body2"
                sx={{
                  color: 'var(--tutoria-texto-secundario, #475569)',
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '0.88rem',
                }}
              >
                <Box component="span" sx={{ color: 'var(--tutoria-texto-secundario, #64748B)' }}>
                  Problema:{' '}
                </Box>
                <Box component="span" sx={{ fontWeight: 600, color: 'var(--tutoria-texto, #1E293B)' }}>
                  {turma.problemaAtual}
                </Box>
              </Typography>
            </Box>
          </Stack>

          {/* Botão Ver sala */}
          <Button
            fullWidth
            variant="contained"
            color="primary"
            onClick={() => onVerSala?.(turma)}
            endIcon={<ArrowForwardRoundedIcon />}
            sx={{
              borderRadius: '24px',
              py: 1.1,
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '0.92rem',
              fontFamily: 'Poppins, sans-serif',
              backgroundColor: 'var(--tutoria-botao-primario, #056AB5)',
              color: '#FFFFFF',
              boxShadow: 'none',
              '&:hover': {
                backgroundColor: 'var(--tutoria-botao-primario-hover, #04538E)',
                boxShadow: '0 4px 12px rgba(5, 106, 181, 0.25)',
              },
            }}
          >
            Ver sala
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
