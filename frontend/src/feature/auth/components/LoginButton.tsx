import Button from "@mui/material/Button";
import LoginIcon from "@mui/icons-material/Login";

export default function LoginButton({ onClick, text, width, maxWidth, height }:
    { onClick: () => void; text: string; width?: string; maxWidth?: string; height?: string }) {
    return (
        <Button variant="contained" color="secondary" startIcon={<LoginIcon />}
            onClick={onClick}
            sx={{
                width: width || "100%",
                maxWidth: maxWidth || "340px",
                fontFamily: "'Poppins', sans-serif",
                fontWeight: 600,
                fontSize: "20px",
                textTransform: "none",
                height: height || "56px",
            }}
        >
            {text}
        </Button>
    )
}