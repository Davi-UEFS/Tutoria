import { Box, Typography, Stack } from '@mui/material';
import mascoteImg from '../../../assets/tutore.png';
import SaudacaoUsuario from './SaudacaoUsuario';
import SalaCodeInput from './SalaCodeInput';

export interface PrimeiroAcessoViewProps {
  nomeAluno?: string;
  onEntrarCodigo?: (codigo: string) => void;
}

/**
 * Visualização da Home para o Primeiro Acesso (aluno sem turmas cadastradas).
 * Exibe o mascote Jacaré Tutoria com notebook, saudação e campo de entrada por código.
 */
export default function PrimeiroAcessoView({
  nomeAluno = 'João',
  onEntrarCodigo,
}: PrimeiroAcessoViewProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        maxWidth: 440,
        mx: 'auto',
        py: { xs: 3, sm: 5 },
        px: 2,
      }}
    >
      <Stack spacing={3.5} alignItems="center" sx={{ width: '100%' }}>
        {/* Mascote Jacaré */}
        <Box
          component="img"
          src={mascoteImg}
          alt="Mascote Tutoria no notebook"
          sx={{
            width: { xs: 210, sm: 250, md: 270 },
            height: 'auto',
            maxHeight: 280,
            objectFit: 'contain',
            filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.06))',
          }}
        />

        {/* Saudação */}
        <SaudacaoUsuario nome={nomeAluno} align="center" />

        {/* Texto explicativo */}
        <Typography
          data-tutorial="aluno-minhas-turmas"
          variant="body1"
          sx={{
            color: 'var(--tutoria-texto-secundario, #64748B)',
            fontSize: { xs: '0.92rem', sm: '1rem' },
            fontFamily: 'Poppins, sans-serif',
            maxWidth: 320,
            lineHeight: 1.5,
          }}
        >
          Insira o código fornecido pelo seu tutor para entrar na sala:
        </Typography>

        {/* Campo com botão embutido */}
        <Box
          data-tutorial="aluno-adicionar-turma"
          sx={{ width: '100%', maxWidth: 360 }}
        >
          <SalaCodeInput
            placeholder="Ex: AFF36B"
            buttonText="Entrar"
            onSubmit={onEntrarCodigo}
          />
        </Box>
      </Stack>
    </Box>
  );
}
