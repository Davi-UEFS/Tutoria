import React from 'react';
import { Card, CardContent, Typography, IconButton } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

interface CriarTurmaCardProps {
  onCriar: () => void;
}

export const CriarTurmaCard: React.FC<CriarTurmaCardProps> = ({ onCriar }) => {
  return (
    <Card
      onClick={onCriar}
      sx={{
        borderRadius: 3,
        border: '2px dashed var(--tutoria-link, #0066B3)',
        backgroundColor: 'var(--tutoria-superficie-sutil, #F7FAFC)',
        cursor: 'pointer',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        p: 2,
        transition: 'all 0.2s',
        '&:hover': {
          backgroundColor: 'var(--tutoria-fundo-info, #EDF5FA)',
        },
      }}
    >
      <CardContent>
        <IconButton
          sx={{
            backgroundColor: 'var(--tutoria-fundo-info, #E8F1F8)',
            color: 'var(--tutoria-link, #0066B3)',
            mb: 1.5,
            '&:hover': { backgroundColor: 'var(--tutoria-superficie-ativa, #D4E5F3)' },
          }}
        >
          <AddIcon fontSize="medium" />
        </IconButton>

        <Typography
          data-tutorial="tutor-criar-turma"
          variant="h6"
          sx={{ color: 'text.primary', mb: 1, fontWeight: 'bold' }}
        >
          Criar Nova Turma
        </Typography>

        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Configure dados da turma, problemas e fórmulas de notas.
        </Typography>
      </CardContent>
    </Card>
  );
};