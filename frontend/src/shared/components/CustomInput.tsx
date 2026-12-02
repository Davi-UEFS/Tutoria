import React from 'react';
import { type TextFieldProps, TextField, InputAdornment, Typography } from '@mui/material';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ViewIconOn from '@mui/icons-material/Visibility';
import ViewIconOff from '@mui/icons-material/VisibilityOff';
import type { SxProps, Theme } from '@mui/material/styles';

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
  questionSx?: SxProps<Theme>;
  variantType?: InputVariant;
  icon?: React.ReactNode;
  question?: string;
  placeholder?: string;
  isHideable?: boolean;
  maxWidth?: number | string;
  width?: number | string;
}

export const CustomInput: React.FC<CustomInputProps> = ({
  variantType = 'text',
  placeholder,
  type,
  icon,
  question,
  questionSx,
  slotProps,
  isHideable = false,
  sx,
  maxWidth = '340px',
  width = '100%',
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
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        boxSizing: 'border-box',
        width: typeof width === 'number' ? `${width}px` : width,
        maxWidth: typeof maxWidth === 'number' ? `${maxWidth}px` : maxWidth,
        margin: '0 auto',
      }}
    >
      {Boolean(question ?? config.question) && (
          <Typography
              component="p"
              sx={{
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 500,
                fontSize: '16px',
                lineHeight: '145%',
                color: 'var(--tutoria-texto, #000000)',
                margin: 0,
                mb: 0.5,
                ...questionSx,
              }}
          >
          {question ?? config.question}
        </Typography>
      )}

      <TextField
        fullWidth
        variant="outlined"
        type={computeInputType()}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start" sx={{ mr: 1.5 }}>
                {icon ?? config.icon}
              </InputAdornment>
            ),
            endAdornment:
              variantType === 'password' || isHideable ? (
                <InputAdornment position="end" sx={{ mr: 1.5, cursor: 'pointer' }}>
                  {showPassword ? (
                    <ViewIconOn
                      onClick={handleTogglePasswordVisibility}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--tutoria-texto, #000)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--tutoria-texto-secundario, #7E7E7E)')}
                    />
                  ) : (
                    <ViewIconOff
                      onClick={handleTogglePasswordVisibility}
                      onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--tutoria-texto, #000)')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--tutoria-texto-secundario, #7E7E7E)')}
                    />
                  )}
                </InputAdornment>
              ) : null,
            ...slotProps?.input,
          },
        }}
        placeholder={placeholder ?? config.placeholder}
        sx={{
          width: '100%',
          '& .MuiOutlinedInput-root': {
            height: '56px',
            backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
            borderRadius: '15px',
            '& fieldset': {
              borderColor: 'var(--tutoria-borda, #DFDFDF)',
              borderWidth: '2px',
            },
            '&:hover fieldset': {
              borderColor: 'var(--tutoria-borda, #DFDFDF)',
            },
            '&.Mui-focused fieldset': {
              borderColor: 'var(--tutoria-borda-destaque, #7E7E7E)',
              borderWidth: '2px',
            },
            '& input': {
              fontFamily: "'Poppins', sans-serif",
              fontSize: '16px',
              color: 'var(--tutoria-texto, #333333)',
              '&::placeholder': {
                color: 'var(--tutoria-texto-secundario, #7E7E7E)',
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