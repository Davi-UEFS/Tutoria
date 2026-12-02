import Footer from './Footer';
import { useState } from 'react';
import { Box, Container } from '@mui/material';
import { Outlet } from 'react-router-dom';
import AppHeader from './AppHeader';
import AppSidebar from './AppSidebar';

interface AdminProfile {
    nome: string;
    fotoPerfilUrl?: string;
}

export default function LayoutComponent() {
    const [menuAberto, setMenuAberto] = useState(false);

    const [usuario] = useState<AdminProfile>(() => {
        try {
            const rawUser = localStorage.getItem('@user');
            const dados = rawUser ? JSON.parse(rawUser) : null;

            return {
                nome: dados?.nome || 'Administrador',
                fotoPerfilUrl: dados?.fotoPerfilUrl || dados?.fotoUrl,
            };
        } catch {
            return { nome: 'Administrador' };
        }
    });

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: '100vh',
                bgcolor: 'var(--tutoria-fundo, #F8FAFC)',
            }}
        >
            <AppHeader
                onMenuClick={() => setMenuAberto(true)}
                userName={usuario.nome}
                userAvatarUrl={usuario.fotoPerfilUrl}
                homePath="/admin/tutores"
            />

            <AppSidebar
                open={menuAberto}
                onClose={() => setMenuAberto(false)}
                userName={usuario.nome}
                userRole="Administrador"
                userAvatarUrl={usuario.fotoPerfilUrl}
            />

            <Box component="main" sx={{ flexGrow: 1, py: 3 }}>
                <Container maxWidth="lg">
                    <Outlet />
                </Container>
            </Box>
            <Footer />
        </Box>
    );
}