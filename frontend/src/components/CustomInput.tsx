import React from 'react';
import { type TextFieldProps, TextField, InputAdornment, Typography, Box } from '@mui/material';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ViewIconOn from '@mui/icons-material/Visibility';
import ViewIconOff from '@mui/icons-material/VisibilityOff';

export type InputVariant = 'email' | 'password' | 'name' | 'text';

interface InputVariantConfig {
  icon: React.ReactNode;
  type: string;
  placeholder: string;
  question?: string;
}

const inputVariantConfigs: Record<InputVariant, InputVariantConfig> = {
  email: {
    icon: <MailOutlineIcon />,
    type: 'email',
    placeholder: 'nome@exemplo.com',
    question: 'E-mail:'
  },
  password: {
    icon: <LockOutlinedIcon />,
    type: 'password',
    placeholder: 'Digite sua senha',
    question: 'Senha:'
  },
  name: {
    icon: null,
    type: 'name',
    placeholder: 'Digite seu nome',
    question: 'Nome:'
  },
  text: {
    icon: null,
    type: 'text',
    placeholder: 'Digite aqui'
  }
};

export interface CustomInputProps extends Omit<TextFieldProps, 'variant'> {
  variantType?: InputVariant;
  icon?: React.ReactNode;
  question?: string;
  placeholder?: string;
  isHideable?: boolean;
}

export const CustomInput: React.FC<CustomInputProps> = ({
  variantType = 'text',
  placeholder,
  type,
  icon,
  question,
  slotProps,
  isHideable = false,
  sx,
  ...restProps
}) => {
  const [showPassword, setShowPassword] = React.useState(false);

  const config = inputVariantConfigs[variantType];
  const handleTogglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const computeInputType = () => {
    if (type) return type;
    if (variantType === 'password') {
      return showPassword ? 'text' : 'password';
    }
    return config.type;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        boxSizing: 'border-box',
        width: '100%', // Força o container a preencher a largura total
        margin: 0,
      }}
    >
      <Typography
        component="p"
        sx={{
          fontFamily: "'Poppins', sans-serif",
          fontWeight: 500,
          fontSize: '16px',
          lineHeight: '145%',
          color: '#000000',
          margin: 0,
          mb: 0.5,
        }}
      >
        {question ?? config.question ?? ''}
      </Typography>

      <TextField
        fullWidth // Ocupa a largura total da Box
        variant="outlined"
        type={computeInputType()}
        slotProps={{
          input: {
            startAdornment: (icon || config.icon) ? (
              <InputAdornment position="start" sx={{ mr: 1.5 }}>
                {icon ?? config.icon}
              </InputAdornment>
            ) : null,

            endAdornment: variantType === 'password' || isHideable ? (
              <InputAdornment position="end" sx={{ mr: 1.5, cursor: 'pointer' }}>
                {showPassword ? (
                  <ViewIconOn
                    onClick={handleTogglePasswordVisibility}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#000')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#7E7E7E')}
                  />
                ) : (
                  <ViewIconOff
                    onClick={handleTogglePasswordVisibility}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#000')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#7E7E7E')}
                  />
                )}
              </InputAdornment>
            ) : null,
            ...slotProps?.input,
          },
        }}
        placeholder={placeholder ?? config.placeholder}
        sx={{
          width: '100%', // Removido o maxWidth: '340px'
          '& .MuiOutlinedInput-root': {
            height: '56px',
            backgroundColor: '#FFFFFF',
            borderRadius: '15px',
            '& fieldset': {
              borderColor: '#DFDFDF',
              borderWidth: '2px',
            },
            '&:hover fieldset': {
              borderColor: '#DFDFDF',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#7E7E7E',
              borderWidth: '2px',
            },
            '& input': {
              fontFamily: "'Poppins', sans-serif",
              fontSize: '16px',
              color: '#333333',
              '&::placeholder': {
                color: '#7E7E7E',
                opacity: 1,
              },
            },
          },
          ...sx,
        }}
        {...restProps}
      />
    </Box>
  );
};

export default CustomInput;