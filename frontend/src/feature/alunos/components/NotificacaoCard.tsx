import { Box, Card, CardContent, Typography, Button, Stack } from '@mui/material';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import type { Notificacao } from '../types';

export interface NotificacaoCardProps {
  notificacao: Notificacao;
  onAction?: (notificacao: Notificacao) => void;
}

/**
 * Card reutilizável de notificação com diferentes estados e estéticas (pendente, nota lançada, informativa).
 */
export default function NotificacaoCard({
  notificacao,
  onAction,
}: NotificacaoCardProps) {
  const isPendente = notificacao.tipo === 'pendente';
  const isNota = notificacao.tipo === 'nota';

  // Cores dinâmicas por estado
  const accentColor = isPendente ? 'var(--tutoria-destaque, #FC5020)' : isNota ? 'var(--tutoria-texto-sucesso, #10B981)' : 'var(--tutoria-link, #056AB5)';
  const lightBgColor = isPendente ? 'var(--tutoria-fundo-aviso, #FFF1EB)' : isNota ? 'var(--tutoria-fundo-sucesso, #E6F9F0)' : 'var(--tutoria-fundo-info, #EBF5FC)';

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '20px',
        border: '1px solid var(--tutoria-borda, #E2E8F0)',
        backgroundColor: 'background.paper',
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.05)',
        },
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          bottom: 0,
          width: '5px',
          backgroundColor: accentColor,
        },
      }}
    >
      <CardContent sx={{ p: { xs: 2.5, sm: 3 }, pl: { xs: 3, sm: 3.5 } }}>
        <Stack spacing={2}>
          {/* Topo: Ícone + Badge e Tempo */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              {/* Box de Ícone */}
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: '10px',
                  backgroundColor: lightBgColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: accentColor,
                }}
              >
                {isPendente && <AssignmentOutlinedIcon sx={{ fontSize: 20 }} />}
                {isNota && <CheckCircleOutlineRoundedIcon sx={{ fontSize: 20 }} />}
                {!isPendente && !isNota && <InfoOutlinedIcon sx={{ fontSize: 20 }} />}
              </Box>

              {/* Badge de Status */}
              <Box
                sx={{
                  px: 1.3,
                  py: 0.4,
                  borderRadius: '12px',
                  backgroundColor: lightBgColor,
                }}
              >
                <Typography
                  sx={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: accentColor,
                    letterSpacing: '0.4px',
                    fontFamily: 'Poppins, sans-serif',
                    textTransform: 'uppercase',
                  }}
                >
                  {notificacao.badgeLabel}
                </Typography>
              </Box>
            </Box>

            {/* Tempo relativo com pontinho colorido */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
              <Typography
                variant="caption"
                sx={{
                  color: 'var(--tutoria-texto-secundario, #64748B)',
                  fontWeight: 500,
                  fontSize: '0.78rem',
                  fontFamily: 'Poppins, sans-serif',
                }}
              >
                {notificacao.tempo}
              </Typography>
              {notificacao.visualizada !== true && (
                <Box
                  aria-label="Não visualizada"
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: accentColor,
                  }}
                />
              )}
            </Box>
          </Box>

          {/* Título e Descrição */}
          <Box>
            <Typography
              variant="subtitle1"
              component="h2"
              sx={{
                fontWeight: 700,
                fontSize: { xs: '0.95rem', sm: '1.02rem' },
                color: 'var(--tutoria-texto, #1E293B)',
                mb: 0.6,
                fontFamily: 'Poppins, sans-serif',
                lineHeight: 1.3,
              }}
            >
              {notificacao.titulo}
            </Typography>

            <Typography
              variant="body2"
              sx={{
                color: 'var(--tutoria-texto-secundario, #475569)',
                fontSize: '0.86rem',
                lineHeight: 1.5,
                fontFamily: 'Poppins, sans-serif',
              }}
            >
              {notificacao.descricao}
              {notificacao.notaValor && (
                <Box
                  component="span"
                  sx={{
                    fontWeight: 700,
                    color: 'var(--tutoria-texto-sucesso, #10B981)',
                    ml: 0.5,
                  }}
                >
                  {notificacao.notaValor}
                </Box>
              )}
            </Typography>
          </Box>

          {/* Ação */}
          {notificacao.acaoLabel && (
            <Box sx={{ pt: 0.5 }}>
              {isPendente || isNota ? (
                <Button
                  variant="contained"
                  onClick={() => onAction?.(notificacao)}
                  endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: '18px !important' }} />}
                  sx={{
                    borderRadius: '24px',
                    px: 2.5,
                    py: 0.8,
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    textTransform: 'none',
                    backgroundColor: accentColor,
                    color: 'var(--tutoria-fundo, #FFFFFF)',
                    boxShadow: 'none',
                    fontFamily: 'Poppins, sans-serif',
                    '&:hover': {
                      backgroundColor: isNota
                        ? '#059669'
                        : 'var(--tutoria-botao-secundario-hover, #D93D13)',
                      boxShadow: isNota
                        ? '0 4px 12px rgba(16, 185, 129, 0.25)'
                        : '0 4px 12px rgba(252, 80, 32, 0.25)',
                    },
                  }}
                >
                  {notificacao.acaoLabel}
                </Button>
              ) : (
                <Button
                  variant="text"
                  onClick={() => onAction?.(notificacao)}
                  endIcon={<ChevronRightRoundedIcon sx={{ fontSize: '18px !important' }} />}
                  sx={{
                    p: 0,
                    minWidth: 'auto',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    textTransform: 'none',
                    color: 'var(--tutoria-link, #056AB5)',
                    fontFamily: 'Poppins, sans-serif',
                    '&:hover': {
                      backgroundColor: 'transparent',
                      textDecoration: 'underline',
                    },
                  }}
                >
                  {notificacao.acaoLabel}
                </Button>
              )}
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
