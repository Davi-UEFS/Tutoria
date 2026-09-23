import React from 'react';
import { type TextFieldProps, TextField, InputAdornment, Typography } from '@mui/material';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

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
  slotProps,
  sx,
  ...restProps
}) => {
    const config = inputVariantConfigs[variantType];

    return (
      <section style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        boxSizing: 'border-box',
        width: 'calc(100% - 20px)',
        margin: '0 10px',
        maxWidth: '340px',}}>
        <Typography
          component="p"
          sx={{
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 500, // Medium
            fontSize: '16px',
            lineHeight: '145%',
            color: '#000000', // Explicit black
            margin: 0,
          }}
        >
          {config.question ?? ''}
        </Typography>
        <TextField
          fullWidth
          variant="outlined"
          type={type ?? config.type}
          slotProps={{
              input: {
                  startAdornment: (
                      <InputAdornment position="start" sx={{ mr: 1.5 }}>
                          {icon ?? config.icon}
                      </InputAdornment>
                  ),
                  ...slotProps?.input,
              },
          }}
          placeholder={placeholder ?? config.placeholder}
          sx={{
          maxWidth: '340px',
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