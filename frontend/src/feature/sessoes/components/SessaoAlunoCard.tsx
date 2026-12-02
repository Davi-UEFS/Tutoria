import { Box, Typography, Avatar } from '@mui/material';

export interface Aluno {
    id: string;
    nome: string;
    fotoUrl?: string;
}

interface AlunoCardProps {
    aluno: Aluno;
}

export function SessaoAlunoCard({ aluno }: AlunoCardProps) {
    return (
        <Box sx={{
            boxSizing: 'border-box',
            width:"300px",
            height: '138px',
            background: 'var(--tutoria-painel, #FFFFFF)',
            border: '1px solid var(--tutoria-borda, #F1F5F9)',
            boxShadow: '2px 4px 4px rgba(0, 0, 0, 0.25)',
            borderRadius: '5px',
            position: 'relative',
            flex: 'none',
            mb: 2
        }}>
            {/* Foto e Máscara */}
            <Box sx={{
                position: 'absolute',
                width: '44.2px',
                height: '44.2px',
                left: '21.22px',
                top: '15.03px',
            }}>
                <Avatar 
                    src={aluno.fotoUrl} 
                    alt={`Foto de ${aluno.nome}`}
                    sx={{
                        width: '44px',
                        height: '44px',
                        backgroundColor: 'var(--tutoria-superficie-sutil, #D9D9D9)',
                        boxShadow: '0px 0px 0px 2px var(--tutoria-painel, #FFFFFF)'
                    }} 
                    data-testid="Avatar"
                />
            </Box>

            {/* Nome */}
            <Typography sx={{
                position: 'absolute',
                left: '75px',
                top: '20px',
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 500,
                fontSize: '12.73px',
                lineHeight: '13px',
                color: 'var(--tutoria-texto, #000000)',
            }}>
                {aluno.nome}
            </Typography>

            {/* TODO: Implementar Funcionalidades Incompletas:
            - Dropdown de cargo
            - Indicador de presença
            - Tags
            */}
        </Box>
    );
}