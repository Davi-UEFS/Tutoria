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
            width: '100%',
            maxWidth: '340px',
            height: '138px',
            background: '#FFFFFF',
            border: '1px solid #F1F5F9',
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
                        backgroundColor: '#D9D9D9',
                        boxShadow: '0px 0px 0px 2px #FFFFFF'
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
                color: '#000000',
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