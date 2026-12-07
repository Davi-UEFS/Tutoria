import { Typography } from '@mui/material';

interface Props {
    texto: string;
    className?: string;
}

export function TextoFeedbackColetivo({ texto, className }: Props) {
    return (
        <Typography
            variant="body1"
            className={className}
            sx={{
                minWidth: 0,
                maxWidth: '100%',
                color: 'var(--tutoria-texto, #293746)',
                fontWeight: 'fontWeightRegular',
                fontStyle: 'normal',
                textAlign: 'left',
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
            }}
        >
            {texto}
        </Typography>
    );
}
