import {Typography, Button, Stack} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import {useNavigate} from 'react-router-dom';
import TutorCardComponent from '../components/TutorCardComponent';

const MOCK_TUTORES = [
    { id: 1, nome: "Julia Silva Santos", email: "julia@uefs.br" },
    { id: 2, nome: "Jorge Duarte", email: "jorge@uefs.br" },
    { id: 3, nome: "Antônio Coutinho", email: "antonio@uefs.br" },
];

export default function TutorListPage() {
    const navigate = useNavigate();

    const handleDelete = (id: number) => {
        console.log(`Solicitada exclusão do tutor com ID: ${id}`);
    };

    return (
            <Stack spacing={3}>
                <Stack
                    direction="row"
                    sx={{ justifyContent: "space-between", alignItems: "center" }}
                >
                    <Typography variant={"h5"} sx={{fontWeight: "bold"}}>
                        Tutores
                    </Typography>
                    <Button
                        variant={"contained"}
                        color={"primary"}
                        startIcon={<AddIcon />}
                        onClick={() => navigate("/admin/tutores/novo")}
                    >
                        Cadastrar novo tutor
                    </Button>
                </Stack>
                {/* Lista: Percorre o array e desenha os cards */}
                <Stack spacing={2}>
                    {MOCK_TUTORES.map((tutor) => (
                        <TutorCardComponent
                            key={tutor.id}
                            tutor={tutor}
                            onDelete={handleDelete}
                        />
                    ))}
                </Stack>
            </Stack>
    );
}