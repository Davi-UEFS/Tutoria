import { Button } from "@mui/material";

export default function TextButton({ text, onClick, variant }:
    { text: string; onClick: () => void; variant?: 'underline' | 'medium' }) {

    const style = {
        background: 'none',
        border: 'none',
        padding: 0,
        font: 'inherit',
        color: variant === 'medium' ? 'secondary.main' : 'inherit',
        fontWeight: variant === 'medium' ? 600 : 'inherit',
        textDecoration: variant === 'medium' ? 'none' : 'underline',
        cursor: 'pointer',
        fontFamily: "'Poppins', sans-serif",
    }

    return (
        <Button
            onClick={onClick} sx={style}
        >
            {text}
        </Button>
    );
}