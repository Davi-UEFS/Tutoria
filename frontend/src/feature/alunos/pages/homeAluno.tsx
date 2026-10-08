import { useState, useMemo } from 'react';
import {
    Box,
    Container,
    Typography,
    Fab,
    Grid,
    Stack,
    Snackbar,
    Alert,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AppHeader from '../../../shared/components/AppHeader';
import AppSidebar, { type SidebarTab } from '../../../shared/components/AppSidebar';
import SaudacaoUsuario from '../components/SaudacaoUsuario';
import TurmaCard from '../components/TurmaCard';
import EntrarSalaModal from '../components/EntrarSalaModal';
import NotificacaoCard from '../components/NotificacaoCard';
import PrimeiroAcessoView from '../components/PrimeiroAcessoView';
import type { Turma, Notificacao } from '../types';

// Dados iniciais baseados na referência visual do Tutoria
const TURMAS_INICIAIS: Turma[] = [
    {
        id: '1',
        nome: 'ENGENHARIA DE SOFTWARE',
        tutor: 'Bianca Santana',
        problemaAtual: 'Problema 1',
        status: 'ativo',
        codigo: 'ES2026A',
    },
    {
        id: '2',
        nome: 'MI - ESTRUTURA DE DADOS',
        tutor: 'Paulo Freire',
        problemaAtual: 'Problema 3',
        status: 'finalizado',
        codigo: 'ED2025B',
    },
];

const NOTIFICACOES_INICIAIS: Notificacao[] = [
    {
        id: '1',
        tipo: 'pendente',
        badgeLabel: 'PENDENTE',
        tempo: 'Há 15 min',
        titulo: 'Autoavaliação Disponível · Sessão 03',
        descricao:
            'A sessão de acompanhamento do Problema 2 foi concluída. Registre sua autoavaliação e avaliação por pares até 23:59.',
        acaoLabel: 'Avaliar agora',
    },
    {
        id: '2',
        tipo: 'nota',
        badgeLabel: 'NOTA LANÇADA',
        tempo: 'Hoje, 10:30',
        titulo: 'Nota do Problema 1 Publicada',
        descricao:
            'O tutor Dr. Antônio Coutinho validou as notas finais do ciclo de Requisitos. Sua nota foi:',
        notaValor: '8,35 / 10',
        acaoLabel: 'Ver boletim e feedback',
    },
];

export default function HomeAlunoPage() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [modalEntrarOpen, setModalEntrarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<SidebarTab>('turmas');
    // const [turmas, setTurmas] = useState<Turma[]>(TURMAS_INICIAIS);
    const [turmas, setTurmas] = useState<Turma[]>([]);
    const [notificacoes] = useState<Notificacao[]>(NOTIFICACOES_INICIAIS);

    // Mensagem de feedback (Snackbar)
    const [snackbar, setSnackbar] = useState<{
        open: boolean;
        message: string;
        severity: 'success' | 'info' | 'error';
    }>({
        open: false,
        message: '',
        severity: 'success',
    });

    // Obter dados dinâmicos do aluno da sessão (localStorage)
    const usuarioLogado = useMemo(() => {
        try {
            const rawUser = localStorage.getItem('@user');
            if (rawUser) {
                const parsed = JSON.parse(rawUser);
                return {
                    nome: parsed.nome || 'João Silva',
                    role: parsed.tipo === 'TUTOR' ? 'Tutor' : 'Estudante',
                    fotoPerfilUrl: parsed.fotoPerfilUrl || undefined,
                };
            }
        } catch {
            // Ignora erro no parse e usa valores padrão
        }
        return {
            nome: 'João Silva',
            role: 'Estudante',
            fotoPerfilUrl: undefined,
        };
    }, []);

    const primeiroNome = usuarioLogado.nome.trim().split(' ')[0] || 'João';

    // Ação ao entrar com código (via Primeiro Acesso ou Modal)
    const handleEntrarComCodigo = (codigo: string) => {
        const novaTurma: Turma = {
            id: String(Date.now()),
            nome: `NOVA TURMA (${codigo.toUpperCase()})`,
            tutor: 'Tutor Responsável',
            problemaAtual: 'Problema 1',
            status: 'ativo',
            codigo: codigo.toUpperCase(),
        };
        setTurmas((prev) => [novaTurma, ...prev]);
        setSnackbar({
            open: true,
            message: `Você entrou na turma com o código ${codigo.toUpperCase()}!`,
            severity: 'success',
        });
    };

    // Ação ao entrar com link
    const handleEntrarComLink = (link: string) => {
        const novaTurma: Turma = {
            id: String(Date.now()),
            nome: 'TURMA VIA LINK',
            tutor: 'Tutor Responsável',
            problemaAtual: 'Problema 1',
            status: 'ativo',
        };
        setTurmas((prev) => [novaTurma, ...prev]);
        setSnackbar({
            open: true,
            message: 'Você entrou na turma com sucesso via link!',
            severity: 'success',
        });
    };

    const handleVerSala = (turma: Turma) => {
        setSnackbar({
            open: true,
            message: `Acessando sala de ${turma.nome}...`,
            severity: 'info',
        });
    };

    const handleNotificacaoAction = (notif: Notificacao) => {
        setSnackbar({
            open: true,
            message: `Abrindo: ${notif.titulo}`,
            severity: 'info',
        });
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#F8FAFC',
            }}
        >
            {/* Header Autenticado Reutilizável */}
            <AppHeader onMenuClick={() => setSidebarOpen(true)} />

            {/* Menu Lateral / Drawer Reutilizável */}
            <AppSidebar
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
                activeTab={activeTab}
                onSelectTab={(tab) => setActiveTab(tab)}
                onAddTurma={() => setModalEntrarOpen(true)}
                userName={usuarioLogado.nome}
                userRole={usuarioLogado.role}
                userAvatarUrl={usuarioLogado.fotoPerfilUrl}
            />

            {/* Conteúdo Principal */}
            <Box component="main" sx={{ flex: 1, py: { xs: 3, sm: 4, md: 5 } }}>
                <Container maxWidth="md">
                    {/* VISUALIZAÇÃO: MINHAS TURMAS */}
                    {activeTab === 'turmas' && (
                        turmas.length === 0 ? (
                            <PrimeiroAcessoView
                                nomeAluno={primeiroNome}
                                onEntrarCodigo={handleEntrarComCodigo}
                            />
                        ) : (
                            <Stack spacing={3}>
                                {/* Saudação */}
                                <SaudacaoUsuario nome={primeiroNome} />

                                {/* Título da Seção */}
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <Typography
                                        variant="h6"
                                        component="h2"
                                        sx={{
                                            color: '#475569',
                                            fontWeight: 600,
                                            fontSize: { xs: '1rem', sm: '1.1rem' },
                                            fontFamily: 'Poppins, sans-serif',
                                        }}
                                    >
                                        Minhas turmas
                                    </Typography>
                                </Box>

                                {/* Grid de Cards de Turmas */}
                                <Grid container spacing={2.5}>
                                    {turmas.map((turma) => (
                                        <Grid size={{ xs: 12, sm: 6 }} key={turma.id}>
                                            <TurmaCard
                                                turma={turma}
                                                onVerSala={handleVerSala}
                                            />
                                        </Grid>
                                    ))}
                                </Grid>
                            </Stack>
                        )
                    )}

                    {/* VISUALIZAÇÃO: NOTIFICAÇÕES */}
                    {activeTab === 'notificacoes' && (
                        <Stack spacing={3}>
                            <Typography
                                variant="h5"
                                component="h1"
                                sx={{
                                    color: '#056AB5',
                                    fontWeight: 800,
                                    fontSize: { xs: '1.35rem', sm: '1.6rem' },
                                    fontFamily: 'Poppins, sans-serif',
                                }}
                            >
                                Notificações
                            </Typography>

                            <Stack spacing={2.5}>
                                {notificacoes.map((notificacao) => (
                                    <NotificacaoCard
                                        key={notificacao.id}
                                        notificacao={notificacao}
                                        onAction={handleNotificacaoAction}
                                    />
                                ))}
                            </Stack>
                        </Stack>
                    )}

                    {/* VISUALIZAÇÃO: DESEMPENHO (Placeholder elegante) */}
                    {activeTab === 'desempenho' && (
                        <Stack spacing={3} alignItems="center" sx={{ py: 6, textAlign: 'center' }}>
                            <Typography
                                variant="h5"
                                sx={{ color: '#056AB5', fontWeight: 800, fontFamily: 'Poppins, sans-serif' }}
                            >
                                Desempenho
                            </Typography>
                            <Typography sx={{ color: '#64748B', maxWidth: 400, fontFamily: 'Poppins, sans-serif' }}>
                                Aqui você poderá acompanhar seus critérios de avaliação, notas de problemas e gráficos de evolução.
                            </Typography>
                        </Stack>
                    )}

                    {/* VISUALIZAÇÃO: PERFIL (Placeholder elegante) */}
                    {activeTab === 'perfil' && (
                        <Stack spacing={3} alignItems="center" sx={{ py: 6, textAlign: 'center' }}>
                            <Typography
                                variant="h5"
                                sx={{ color: '#056AB5', fontWeight: 800, fontFamily: 'Poppins, sans-serif' }}
                            >
                                Perfil do Aluno
                            </Typography>
                            <Typography sx={{ color: '#64748B', maxWidth: 400, fontFamily: 'Poppins, sans-serif' }}>
                                {usuarioLogado.nome} — {usuarioLogado.role}
                            </Typography>
                        </Stack>
                    )}
                </Container>
            </Box>

            {/* Botão Flutuante (FAB) de Adicionar Turma */}
            {activeTab === 'turmas' && turmas.length > 0 && (
                <Fab
                    color="secondary"
                    aria-label="Adicionar turma"
                    onClick={() => setModalEntrarOpen(true)}
                    sx={{
                        position: 'fixed',
                        bottom: { xs: 24, sm: 32 },
                        right: { xs: 20, sm: 32 },
                        width: 58,
                        height: 58,
                        backgroundColor: '#FC5020',
                        boxShadow: '0 8px 24px rgba(252, 80, 32, 0.38)',
                        '&:hover': {
                            backgroundColor: '#D93D13',
                        },
                    }}
                >
                    <AddRoundedIcon sx={{ fontSize: 32, color: '#FFFFFF' }} />
                </Fab>
            )}

            {/* Modal Reutilizável "Entrar em sala" */}
            <EntrarSalaModal
                open={modalEntrarOpen}
                onClose={() => setModalEntrarOpen(false)}
                onEntrarCodigo={handleEntrarComCodigo}
                onEntrarLink={handleEntrarComLink}
            />

            {/* Snackbar de Feedback */}
            <Snackbar
                open={snackbar.open}
                autoHideDuration={4000}
                onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    severity={snackbar.severity}
                    onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
                    sx={{
                        borderRadius: '14px',
                        fontFamily: 'Poppins, sans-serif',
                        boxShadow: '0 6px 20px rgba(0, 0, 0, 0.12)',
                    }}
                >
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </Box>
    );
}
