import { useState } from 'react';
import type { KeyboardEvent, ChangeEvent } from 'react';
import { Box, InputBase, Button } from '@mui/material';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import type { SxProps, Theme } from '@mui/material/styles';

export interface SalaCodeInputProps {
  placeholder?: string;
  buttonText?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (val: string) => void;
  onSubmit?: (val: string) => void;
  disabled?: boolean;
  fullWidth?: boolean;
  sx?: SxProps<Theme>;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
}

/**
 * Componente reutilizável de campo de código/link com botão de ação integrado ("Entrar ->").
 * Utilizado na Home de Primeiro Acesso e no modal "Entrar em sala".
 */
export default function SalaCodeInput({
  placeholder = 'Ex: AFF36B',
  buttonText = 'Entrar',
  value: controlledValue,
  defaultValue = '',
  onChange,
  onSubmit,
  disabled = false,
  fullWidth = true,
  sx,
  inputProps,
}: SalaCodeInputProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : internalValue;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value;
    if (!isControlled) {
      setInternalValue(newVal);
    }
    onChange?.(newVal);
  };

  const handleSubmit = () => {
    if (disabled || !currentValue.trim()) return;
    onSubmit?.(currentValue.trim());
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'var(--tutoria-superficie-sutil, #EDF2F7)',
        borderRadius: '30px',
        p: '6px 6px 6px 18px',
        width: fullWidth ? '100%' : 'auto',
        boxSizing: 'border-box',
        transition: 'all 0.2s ease',
        border: '1.5px solid transparent',
        '&:focus-within': {
          borderColor: 'var(--tutoria-link, #056AB5)',
          backgroundColor: 'var(--tutoria-superficie-sutil, #F3F7FA)',
        },
        ...sx,
      }}
    >
      <InputBase
        value={currentValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        inputProps={{
          'aria-label': placeholder,
          ...inputProps,
        }}
        sx={{
          flex: 1,
          fontFamily: 'Poppins, sans-serif',
          fontSize: { xs: '0.9rem', sm: '0.95rem' },
          color: 'var(--tutoria-texto, #2D3748)',
          '& input::placeholder': {
            color: 'var(--tutoria-texto-secundario, #8A99A8)',
            opacity: 1,
          },
        }}
      />

      <Button
        variant="contained"
        color="primary"
        onClick={handleSubmit}
        disabled={disabled || !currentValue.trim()}
        endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: '18px !important' }} />}
        sx={{
          borderRadius: '24px',
          px: { xs: 2.2, sm: 2.8 },
          py: 0.9,
          textTransform: 'none',
          fontWeight: 600,
          fontSize: { xs: '0.85rem', sm: '0.9rem' },
          fontFamily: 'Poppins, sans-serif',
          backgroundColor: 'var(--tutoria-botao-primario, #056AB5)',
          color: '#FFFFFF',
          boxShadow: 'none',
          whiteSpace: 'nowrap',
          minWidth: 'auto',
          '&:hover': {
            backgroundColor: 'var(--tutoria-botao-primario-hover, #04538E)',
            boxShadow: '0 4px 10px rgba(5, 106, 181, 0.25)',
          },
          '&.Mui-disabled': {
            backgroundColor: 'var(--tutoria-superficie-ativa, #B4C9DA)',
            color: '#FFFFFF',
          },
        }}
      >
        {buttonText}
      </Button>
    </Box>
  );
}
