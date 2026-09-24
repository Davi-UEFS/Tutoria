import {Stack, Typography} from '@mui/material';
import {useNavigate} from 'react-router-dom';
import TutorForm from '../components/TutorForm';
import type {TutorFormData} from '../components/TutorForm';

export default function TutorCreatePage() {
    const navigate = useNavigate();

    const handleSave = (data: TutorFormData) => {
        console.log("Dados do novo tutor:", data);
        // Futuro: chamada para a API (POST /tutores)
        navigate("/admin/tutores");
    };

    return(
        <Stack spacing={3}>
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
                Cadastrar usuário de tutor
            </Typography>
            <TutorForm onSubmit={handleSave} />
        </Stack>
    );
}