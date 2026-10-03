import { AppBar, Toolbar, IconButton, Box, Container } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { Outlet } from 'react-router-dom';
import logoSvg from '../../assets/vertical_logo.svg';

export default function LayoutComponent() {
    return (
        <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
            {/* Cabeçalho */}
            <AppBar
                position="sticky"
                elevation={0}
                sx={{
                    bgcolor: 'background.default',
                    borderBottom: 1,
                    borderColor: 'divider'
                }}
            >
                <Toolbar>
                    <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
                        <Box
                            component="img"
                            src={logoSvg}
                            alt="Logo Tutoria"
                            sx={{ height: 36, width: 'auto' }}
                        />
                    </Box>

                    {/* Botão do menu */}
                    <IconButton
                        aria-label="menu de navegação"
                        edge={"end"}
                    >
                        <MenuIcon sx={{ color: 'text.primary' }} />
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