import React from 'react';
import { Tabs, Tab, Box } from '@mui/material';

interface SessaoTabsProps {
  value: number;
  onChange: (event: React.SyntheticEvent, newValue: number) => void;
}

export const SessaoTabs: React.FC<SessaoTabsProps> = ({ value, onChange }) => {
  return (
    <Box sx={{ borderBottom: 1, borderColor: 'var(--tutoria-borda, #EEF2F6)', mb: 3 }}>
      <Tabs
        value={value}
        onChange={onChange}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '15px',
            color: 'var(--tutoria-texto-secundario, #666666)',
            minWidth: 'auto',
            px: 2,
          },
          '& .Mui-selected': {
            color: 'var(--tutoria-destaque, #FF5722) !important',
            fontWeight: 700,
          },
          '& .MuiTabs-indicator': {
            backgroundColor: 'var(--tutoria-destaque, #FF5722)',
            height: '3px',
            borderRadius: '3px 3px 0 0',
          },
        }}
      >
        <Tab label="Geral" />
        <Tab label="Sessões" />
        <Tab label="Sessão Atual" />
        <Tab label="Problema" />
        <Tab label="Turma" />
      </Tabs>
    </Box>
  );
};
