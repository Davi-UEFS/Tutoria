import React from 'react';
import { Card, CardContent, Typography, Box, Button } from '@mui/material';
import AccountTreeOutlined from '@mui/icons-material/AccountTreeOutlined';
import StatusBadge from '../../../shared/components/StatusBadge';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

export interface Turma {
  id: string;
  nome: string;
  tutor: string;
  disciplina: string;
  status: 'Ativa' | 'Finalizado';
}

interface TurmaCardProps {
  turma: Turma;
  onVerSala: (id: string) => void;
}

export const TurmaCardComponent: React.FC<TurmaCardProps> = ({ turma, onVerSala }) => {
  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 3,
        p: 1,
        borderColor: 'var(--tutoria-borda, #E0E0E0)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justify: 'space-between', 
      }}
    >
      <CardContent sx={{ flexGrow: 1 }}>
        {/* Cabeçalho do Card */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Box
            sx={{
              backgroundColor: 'var(--tutoria-fundo-info, #E8F1F8)',
              p: 1,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <AccountTreeOutlined sx={{ color: 'var(--tutoria-link, #0066B3)' }} />
          </Box>
          <StatusBadge status={turma.status === 'Ativa' ? 'ativo' : 'inativo'}
            label={turma.status === 'Ativa' ? 'Ativa' : 'Inativa'} />
        </Box>

        {/* Nome da Turma */}
        <Typography variant="h6" sx={{ color: 'var(--tutoria-texto, #1B2A4A)', mb: 2, fontWeight: 'bold' }}>
          {turma.nome}
        </Typography>

        {/* Detalhes */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            <strong>Tutor:</strong> {turma.tutor}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            <strong>Disciplina:</strong> {turma.disciplina}
          </Typography>
        </Box>
      </CardContent>

      <Box sx={{ p: 2, pt: 0 }}>
        <Button
          type="submit"
          variant="contained"
          color="primary"
          disableElevation
          endIcon={<ArrowForwardIcon />}
          sx={{
            width: '100%',
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 600,
            fontSize: '14px',
            textTransform: 'none',
            height: '44px',
            borderRadius: '8px',
          }}
          onClick={() => onVerSala(turma.id)}
        >
          Ver sala
        </Button>
      </Box>
    </Card>
  );
};