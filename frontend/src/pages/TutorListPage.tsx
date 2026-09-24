import {Typography, Button, Stack, TextField, InputAdornment, Tab, Tabs} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import {useNavigate} from 'react-router-dom';
import TutorCardComponent from '../components/TutorCardComponent';

const MOCK_TUTORES = [
    { id: "1", nome: "Julia Silva Santos", email: "julia@uefs.br" },
    { id: "2", nome: "Jorge Duarte", email: "jorge@uefs.br" },
    { id: "3", nome: "Antônio Coutinho", email: "antonio@uefs.br" },
];

export default function TutorListPage() {
    const navigate = useNavigate();

    const handleDelete = (id: string) => {
        console.log(`Solicitada exclusão do tutor com ID: ${id}`);
    };

    return (

            <Stack spacing={3}>
                <Stack spacing={0.5}>
                    <Typography variant="overline" color="primary" sx={{ fontWeight: "bold" }}>
                        ADMINISTRADOR
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: "bold", color: "common.black" }}>
                        Bom dia!
                        {/*TODO: usar nome do usuário autenticado*/}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "grey.600" }}>
                        Acompanhe a estrutura acadêmica e mantenha os modelos de avaliação claros e consistentes.
                    </Typography>
                </Stack>
                {/* TODO: cards de estatística (Turmas, Modelos — fora de escopo) */}

                {/* Navegação entre abas */}
                <Tabs value={0} indicatorColor="primary" textColor="primary">
                    <Tab label="Gerir tutores" value={0} />
                    <Tab label="Modelos" value={1} disabled />
                </Tabs>

                <Button
                    fullWidth
                    variant={"contained"}
                    color={"primary"}
                    startIcon={<AddIcon />}
                    onClick={() => navigate("/admin/tutores/novo")}
                >
                    Cadastrar novo tutor
                </Button>

                {/* Campo de Pesquisa */}
                <TextField
                    fullWidth
                    size="small"
                    placeholder="Pesquisar tutor..."
                    slotProps={{
                        input: {
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon color="action" />
                                </InputAdornment>
                            ),
                        },
                    }}
                />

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