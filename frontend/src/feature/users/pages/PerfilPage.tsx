import React, { useEffect, useState } from 'react';
import {
    Alert,
    Box,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Paper,
    Typography,
    Avatar,
    Grid,
    Button,
    Chip,
    Divider,
    Link as MuiLink,
    TextField,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import GridViewIcon from '@mui/icons-material/GridView';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { isAxiosError } from 'axios';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { alunoService } from '../../../shared/services/alunoService';
import { inscricaoService } from '../../../shared/services/inscricaoService';
import { turmaService } from '../../../shared/services/turmaService';
import { clearAuthSession } from '../../../shared/utils/authUtils';

export const PerfilPage: React.FC = () => {
    const navigate = useNavigate();

    const getUsuarioLocal = () => {
        const rawUser = localStorage.getItem('@user');
        if (!rawUser) return null;

        try {
            const parsed = JSON.parse(rawUser);
            const isTutor =
                parsed.tipo === 'TUTOR' || parsed.tipo === 'PROFESSOR';

            return {
                nome: parsed.nome,
                email: parsed.email,
                cargo: isTutor ? 'Tutor / Professor' : 'Estudante',
                isTutor,
                fotoUrl: parsed.fotoPerfilUrl,
                turmasAtivas: parsed.turmasAtivasCount,
                alunosSobTutoria: parsed.alunosCount,
            };
        } catch (error) {
            console.error('Erro ao ler usuário do localStorage', error);
            return null;
        }
    };

    const [usuario, setUsuario] = useState(getUsuarioLocal);
    const [dialogoDesativacaoAberto, setDialogoDesativacaoAberto] = useState(false);
    const [nomeParaConfirmar, setNomeParaConfirmar] = useState('');
    const [desativando, setDesativando] = useState(false);
    const [erroDesativacao, setErroDesativacao] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;

        const carregarPerfil = async () => {
            try {
                const perfil = await alunoService.buscarMeuPerfil();

                if (!isMounted) return;

                const rawUser = localStorage.getItem('@user');
                if (!rawUser) return;

                const parsed = JSON.parse(rawUser);
                const updatedUser = {
                    ...parsed,
                    id: perfil.id,
                    nome: perfil.nome,
                    email: perfil.email,
                    matricula: perfil.matricula,
                    fotoPerfilUrl: perfil.fotoPerfilUrl,
                    fotoUrl: perfil.fotoPerfilUrl,
                    ativo: perfil.ativo,
                };

                const isTutor =
                    updatedUser.tipo === 'TUTOR' ||
                    updatedUser.tipo === 'PROFESSOR';
                let turmasAtivas = updatedUser.turmasAtivasCount;
                let alunosSobTutoria = updatedUser.alunosCount;

                if (isTutor) {
                    const respostaTurmas = await turmaService.listarMinhasTurmas(false, 0, 100);
                    turmasAtivas = respostaTurmas.content.filter((turma) => turma.ativa).length;
                    updatedUser.turmasAtivasCount = turmasAtivas;

                    const alunosIds = new Set<string>();

                    await Promise.all(
                        respostaTurmas.content
                            .filter((turma) => turma.ativa)
                            .map(async (turma) => {
                                let pagina = 0;
                                let totalPaginas = 1;

                                while (pagina < totalPaginas) {
                                    const respostaAlunos = await inscricaoService.listarAlunosDaTurma(
                                        turma.id,
                                        pagina,
                                        100,
                                    );

                                    respostaAlunos.content.forEach((aluno) => alunosIds.add(aluno.id));
                                    totalPaginas = respostaAlunos.totalPages;
                                    pagina += 1;
                                }
                            }),
                    );

                    alunosSobTutoria = alunosIds.size;
                    updatedUser.alunosCount = alunosSobTutoria;
                }

                localStorage.setItem('@user', JSON.stringify(updatedUser));

                setUsuario({
                    nome: perfil.nome,
                    email: perfil.email,
                    cargo: isTutor ? 'Tutor / Professor' : 'Estudante',
                    isTutor,
                    fotoUrl: perfil.fotoPerfilUrl,
                    turmasAtivas,
                    alunosSobTutoria,
                });
            } catch (error) {
                console.error('Erro ao buscar perfil do backend', error);
            }
        };

        void carregarPerfil();

        return () => {
            isMounted = false;
        };
    }, []);

    if (!usuario) {
        return null;
    }

    // Iniciais do avatar a partir do nome recebido
    const iniciais = usuario.nome
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((n: string) => n[0].toUpperCase())
        .join('');

    const confirmarDesativacao = async () => {
        if (nomeParaConfirmar.trim() !== usuario.nome) return;

        setDesativando(true);
        setErroDesativacao(null);

        try {
            await alunoService.desativarMinhaConta();
            clearAuthSession();
            navigate('/login', { replace: true });
        } catch (error) {
            console.error('Erro ao desativar a conta', error);
            const mensagem = isAxiosError<{ erro?: string; message?: string }>(error)
                ? error.response?.data?.erro || error.response?.data?.message
                : undefined;
            setErroDesativacao(mensagem || 'Não foi possível desativar sua conta. Tente novamente.');
        } finally {
            setDesativando(false);
        }
    };

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            {/* ================= 1. BANNER SUPERIOR ================= */}
            <Paper
                elevation={0}
                sx={{
                    backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                    color: '#FFFFFF',
                    p: { xs: 3, md: 4 },
                    borderRadius: 4,
                    mb: 5,
                    minHeight: '160px',
                }}
            >
                <Typography
                    variant="h4"
                    sx={{
                        fontWeight: 800,
                        mb: 1,
                        display: 'flex',
                        gap: 1,
                        fontSize: { xs: '1.8rem', md: '2.2rem' },
                    }}
                >
                    Meu <Box component="span" sx={{ color: 'var(--tutoria-destaque, #FF5722)' }}>Perfil</Box>
                </Typography>
                <Typography
                    variant="body1"
                    sx={{ opacity: 0.9, maxWidth: '600px', fontSize: '14px', lineHeight: 1.5 }}
                >
                    Consulte seus dados cadastrais e acompanhe o resumo das suas turmas de
                    Aprendizagem Baseada em Problemas (PBL).
                </Typography>
            </Paper>

            {/* ================= 2. CONTEÚDO PRINCIPAL (CARD LATERAL + DADOS) ================= */}
            <Grid container spacing={3} sx={{ mt: -4 }}>
                {/* LADO ESQUERDO: CARD DE IDENTIFICAÇÃO DO PERFIL */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Paper
                        elevation={0}
                        sx={{
                            p: 3,
                            borderRadius: 4,
                            border: '1px solid var(--tutoria-borda, #E0E0E0)',
                            backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            position: 'relative',
                            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)',
                        }}
                    >
                        {/* Avatar em sobreposição ao Banner */}
                        <Avatar
                            src={usuario.fotoUrl}
                            sx={{
                                width: 100,
                                height: 100,
                                mt: -6,
                                mb: 2,
                                bgcolor: 'var(--tutoria-fundo-info, #C3DDF2)',
                                color: 'var(--tutoria-link, #0066B3)',
                                fontSize: '2rem',
                                fontWeight: 800,
                                border: '4px solid var(--tutoria-painel, #FFFFFF)',
                                boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
                            }}
                        >
                            {iniciais}
                        </Avatar>

                        <Typography variant="h6" sx={{ fontWeight: 800, color: 'var(--tutoria-texto, #1B2A4A)', mb: 0.5 }}>
                            {usuario.nome}
                        </Typography>

                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: '13px' }}>
                            {usuario.email}
                        </Typography>

                        {/* Badge do Cargo */}
                        <Chip
                            icon={<CheckCircleOutlineIcon sx={{ fontSize: '16px !important', color: '#FFFFFF !important' }} />}
                            label={usuario.cargo}
                            sx={{
                                backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                                color: '#FFFFFF',
                                fontWeight: 700,
                                fontSize: '12px',
                                px: 1,
                                mb: 3,
                                height: '32px',
                                borderRadius: '16px',
                            }}
                        />

                        {/* Cards de Métricas (Apenas para Tutores ou conforme a regra) */}
                        {usuario.isTutor && (
                            <Grid container spacing={2} sx={{ width: '100%', mt: 1 }}>
                                <Grid size={{ xs: 6 }}>
                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: 2,
                                            borderRadius: 3,
                                            backgroundColor: 'var(--tutoria-superficie-sutil, #F7FAFC)',
                                            border: '1px solid var(--tutoria-borda, #EEF2F6)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <GridViewIcon sx={{ color: 'var(--tutoria-link, #0066B3)', mb: 0.5, fontSize: '20px' }} />
                                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'var(--tutoria-link, #0066B3)' }}>
                                            {usuario.turmasAtivas}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px', mt: 0.5 }}>
                                            Turmas ativas
                                        </Typography>
                                    </Paper>
                                </Grid>

                                <Grid size={{ xs: 6 }}>
                                    <Paper
                                        elevation={0}
                                        sx={{
                                            p: 2,
                                            borderRadius: 3,
                                            backgroundColor: 'var(--tutoria-superficie-sutil, #F7FAFC)',
                                            border: '1px solid var(--tutoria-borda, #EEF2F6)',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <GroupOutlinedIcon sx={{ color: 'var(--tutoria-link, #0066B3)', mb: 0.5, fontSize: '20px' }} />
                                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'var(--tutoria-link, #0066B3)' }}>
                                            {usuario.alunosSobTutoria}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px', mt: 0.5 }}>
                                            Alunos sob tutoria
                                        </Typography>
                                    </Paper>
                                </Grid>
                            </Grid>
                        )}
                    </Paper>
                </Grid>

                {/* LADO DIREITO: CARD DE DADOS DA CONTA */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Paper
                        elevation={0}
                        sx={{
                            p: { xs: 3, sm: 4 },
                            borderRadius: 4,
                            border: '1px solid var(--tutoria-borda, #E0E0E0)',
                            backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
                            boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)',
                        }}
                    >
                        {/* Cabeçalho da Seção com Ícone e Botão Editar */}
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                mb: 3,
                                flexWrap: 'wrap',
                                gap: 2,
                            }}
                        >
                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                <Box
                                    sx={{
                                        backgroundColor: 'var(--tutoria-fundo-info, #E8F1F8)',
                                        p: 1,
                                        borderRadius: 2,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <PersonOutlineIcon sx={{ color: 'var(--tutoria-link, #0066B3)' }} />
                                </Box>
                                <Box>
                                    <Typography variant="h6" sx={{ fontWeight: 800, color: 'var(--tutoria-texto, #1B2A4A)', fontSize: '16px' }}>
                                        Dados da conta
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        Informações cadastradas na plataforma.
                                    </Typography>
                                </Box>
                            </Box>

                            <Button
                                variant="contained"
                                startIcon={<EditIcon />}
                                onClick={() => navigate('/editar')}
                                sx={{
                                    backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                                    color: '#FFFFFF',
                                    textTransform: 'none',
                                    borderRadius: 2,
                                    px: 2.5,
                                    py: 1,
                                    fontWeight: 700,
                                    fontSize: '13px',
                                    boxShadow: 'none',
                                    '&:hover': {
                                        backgroundColor: 'var(--tutoria-botao-primario-hover, #005290)',
                                        boxShadow: 'none',
                                    },
                                }}
                            >
                                Editar perfil
                            </Button>
                        </Box>

                        {/* Informações Cadastrais (Grid Nome / Email) */}
                        <Grid container spacing={3} sx={{ mb: 3 }}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    Nome completo
                                </Typography>
                                <Typography variant="body1" sx={{ fontWeight: 800, color: 'var(--tutoria-texto, #1B2A4A)' }}>
                                    {usuario.nome}
                                </Typography>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 6 }}>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    E-mail institucional
                                </Typography>
                                <Typography variant="body1" sx={{ fontWeight: 800, color: 'var(--tutoria-texto, #1B2A4A)' }}>
                                    {usuario.email}
                                </Typography>
                            </Grid>
                        </Grid>

                        <Divider sx={{ my: 2.5, borderColor: 'var(--tutoria-borda, #EEF2F6)' }} />

                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5 }}>
                            <Button
                                variant="contained"
                                onClick={() => navigate('/redefinir-senha')}
                                sx={{
                                    backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                                    color: '#FFFFFF',
                                    textTransform: 'none',
                                    borderRadius: 2,
                                    px: 2.5,
                                    py: 1,
                                    fontWeight: 700,
                                    fontSize: '13px',
                                    boxShadow: 'none',
                                    '&:hover': {
                                        backgroundColor: 'var(--tutoria-botao-primario-hover, #005290)',
                                        boxShadow: 'none',
                                    },
                                }}
                            >
                                Trocar senha
                            </Button>

                            <Typography variant="body2" color="text.secondary">
                                Precisa alterar sua senha?{' '}
                                <Box
                                    component="span"
                                    onClick={() => navigate('/recuperar-senha')}
                                    sx={{
                                        color: 'var(--tutoria-link, #0066B3)',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        textDecoration: 'underline',
                                        '&:hover': {
                                            color: 'var(--tutoria-link, #004070)',
                                        },
                                    }}
                                >
                                    Recuperar senha
                                </Box>
                            </Typography>
                        </Box>

                        <Divider sx={{ my: 2.5, borderColor: 'var(--tutoria-borda, #EEF2F6)' }} />

                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'error.main' }}>
                                Encerrar conta
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Você pode desativar sua conta e encerrar seu acesso à plataforma.
                            </Typography>
                            <Button
                                variant="outlined"
                                color="error"
                                onClick={() => {
                                    setErroDesativacao(null);
                                    setNomeParaConfirmar('');
                                    setDialogoDesativacaoAberto(true);
                                }}
                            >
                                Desativar minha conta
                            </Button>
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            <Dialog
                open={dialogoDesativacaoAberto}
                onClose={() => {
                    if (!desativando) {
                        setDialogoDesativacaoAberto(false);
                        setNomeParaConfirmar('');
                    }
                }}
                aria-labelledby="dialogo-desativacao-titulo"
            >
                <DialogTitle id="dialogo-desativacao-titulo">Desativar conta?</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        A desativação encerra seu acesso à plataforma, mas não apaga imediatamente todos os
                        registros acadêmicos associados à sua participação. Alguns dados poderão ser mantidos
                        pelo período necessário e quando houver fundamento legal, conforme os{' '}
                        <MuiLink component={RouterLink} to="/termos-de-uso#encerramento">
                            Termos de Uso
                        </MuiLink>.
                    </DialogContentText>
                    <Typography sx={{ mt: 2 }}>
                        Para confirmar, digite exatamente o nome associado à conta:
                    </Typography>
                    <Box
                        sx={{
                            mt: 1,
                            px: 1.5,
                            py: 1,
                            border: '1px solid',
                            borderColor: 'error.main',
                            borderLeftWidth: 4,
                            borderRadius: 1,
                            bgcolor: 'action.hover',
                            overflowWrap: 'anywhere',
                        }}
                    >
                        <Typography variant="subtitle1" fontWeight="bold">
                            {usuario.nome}
                        </Typography>
                    </Box>
                    <TextField
                        autoFocus
                        fullWidth
                        label="Nome da conta"
                        helperText="Digite o nome destacado acima para habilitar a desativação."
                        value={nomeParaConfirmar}
                        onChange={event => setNomeParaConfirmar(event.target.value)}
                        sx={{ mt: 2 }}
                    />
                    {erroDesativacao && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                            {erroDesativacao}
                        </Alert>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button
                        onClick={() => {
                            setDialogoDesativacaoAberto(false);
                            setNomeParaConfirmar('');
                        }}
                        disabled={desativando}
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={() => void confirmarDesativacao()}
                        color="error"
                        variant="contained"
                        disabled={desativando || nomeParaConfirmar.trim() !== usuario.nome}
                    >
                        {desativando ? 'Desativando...' : 'Confirmar desativação'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};
