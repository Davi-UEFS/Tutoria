import { AppBar, Toolbar, Typography, IconButton, Box, Container } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Outlet } from 'react-router-dom';

export default function LayoutComponent() {
    return (
        <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
            {/* Cabeçalho */}
            <AppBar position="sticky" color="primary">
                <Toolbar>
                    {/* Logo com flexGrow para empurrar o ícone para a direita */}
                    <Typography
                        variant="h6"
                        component="span"
                        sx={{ flexGrow: 1 }}
                    >
                        tutoria
                    </Typography>

                    {/* Botão do menu */}
                    <IconButton
                        color="inherit"
                        aria-label="menu de navegação"
                    >
                        <MenuIcon />
                    </IconButton>
                </Toolbar>
            </AppBar>

            {/* Área principal semântica com o Outlet */}
            <Box component="main" sx={{ flexGrow: 1, py: 3 }}>
                <Container maxWidth="lg">
                    <Outlet />
                </Container>
            </Box>
        </Box>
    );
}