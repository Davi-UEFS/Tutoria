import React from 'react';
import { type TextFieldProps, TextField, InputAdornment, Typography } from '@mui/material';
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
  /*
  Selecionar variantType como 'email', 'password', 'name' ou 'text' para definir o tipo de input e o ícone correspondente.
  Se não for especificado, o padrão será 'text'.
  'email' - Ícone de e-mail, com enunciado "E-mail:"
  'password' - Ícone de cadeado, com enunciado "Senha:"
  'name' - Sem ícone, com enunciado "Nome:"
  'text' - Sem ícone, sem enunciado, apenas o campo de texto.
  */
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
  }

  const computeInputType = () => {
    if (type) return type; // Explicit prop override wins
    if (variantType === 'password') {
      return showPassword ? 'text' : 'password';
    }
    return config.type;
  };

  return (

    <section style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      boxSizing: 'border-box',
      width: '100%',
      margin: '0',
      // maxWidth: '340px', COMENTEI PQ TAVA DANDO PROBLEMA DE RESPONSIVIDADE, MAS SE QUISER VOLTAR, DESCOMENTE
    }}>
      <Typography
        component="p"
        sx={{
          fontFamily: "'Poppins', sans-serif",
          fontWeight: 500, // Medium
          fontSize: '16px',
          lineHeight: '145%',
          color: '#000000', // Explicit black
          margin: 0,
          mb: 0.5,
        }}
      >
        {question ?? config.question ?? ''}
      </Typography>

      <TextField
        fullWidth={true}
        variant="outlined"
        type={computeInputType()}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start" sx={{ mr: 1.5 }}>
                {icon ?? config.icon}
              </InputAdornment>
            ),

            endAdornment: variantType === 'password' || isHideable ? (
              <InputAdornment position="end" sx={{ mr: 1.5, cursor: 'pointer' }}>
                {showPassword ? (
                  <ViewIconOn onClick={handleTogglePasswordVisibility}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#000'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#7E7E7E'} />
                ) : (
                  <ViewIconOff onClick={handleTogglePasswordVisibility}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#000'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#7E7E7E'} />
                )}
              </InputAdornment>
            ) : null,
            ...slotProps?.input,
          },
        }}
        placeholder={placeholder ?? config.placeholder}
        sx={{
        // maxWidth: '340px', COMENTEI PQ TAVA DANDO PROBLEMA DE RESPONSIVIDADE, MAS SE QUISER VOLTAR, DESCOMENTE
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
    </section>
  );
};

export default CustomInput;