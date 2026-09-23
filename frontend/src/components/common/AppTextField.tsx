import { TextField, Typography, Box } from '@mui/material';
import type { TextFieldProps, SxProps } from '@mui/material';
import { styled, type Theme } from '@mui/material/styles';
import type { ReactNode } from 'react';

const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 12,
    backgroundColor: theme.palette.common.white,

    '& fieldset': {
      borderColor: '#E0E0E0',
    },
    '&:hover fieldset': {
      borderColor: '#BDBDBD',
    },
    '&.Mui-focused fieldset': {
      borderColor: theme.palette.primary.main,
      borderWidth: 1,
    },
    '&.Mui-error fieldset': {
      borderColor: theme.palette.error.main,
    },
  },
  '& .MuiInputBase-input': {
    padding: '14px 16px',
    fontSize: 15,
    color: theme.palette.text.primary,

    '&::placeholder': {
      color: '#9E9E9E',
      opacity: 1,
    },
  },
}));

type AppTextFieldProps = Omit<TextFieldProps, 'label' | 'required'> & {
  label?: ReactNode;
  required?: boolean;
  containerSx?: SxProps<Theme>;
};

export default function AppTextField({
  label,
  required = false,
  containerSx,
  ...textFieldProps
}: AppTextFieldProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.75, ...containerSx }}>
      {label && (
        <Typography
          variant="caption"
          sx={{
            fontFamily: '"Poppins", sans-serif',
            fontWeight: 500, // Medium
            fontSize: 15,    // 12px
            color: '#000000', // Preto puro conforme pedido
          }}
        >
          {label}
          {required && (
            <Box component="span" sx={{ color: 'error.main', ml: 0.5 }}>
              *
            </Box>
          )}
        </Typography>
      )}

      <StyledTextField
        variant="outlined"
        fullWidth
        required={required}
        {...textFieldProps}
      />
    </Box>
  );
}