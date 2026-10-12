import { useEffect, useState } from 'react';
import { Box, IconButton, Stack, Button, Typography, Dialog, DialogTitle, DialogContent, Alert } from '@mui/material';
import MenuIcon from "@mui/icons-material/Menu";
import { Add } from '@mui/icons-material';
import VerticalLogo from '../../../shared/components/VerticalLogo';
import Header from '../../../shared/components/AppScreenHeader'
import CustomInput from '../../../shared/components/CustomInput';
import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import { useNavigate } from 'react-router-dom';
import { type Sessao } from '../services/sessaoService';
import { type Problema, criarSessao } from '../services/sessaoService';
import { ProblemaDropdown } from '../components/ProblemaDropdown';
import { SessaoHeader } from '../components/SessaoHeader';

export default function verSessaoPage() {
    const navigate = useNavigate();

    const [sessao, setSessao] = useState<Sessao | null>(null);
    const [sessaoCriacao, setSessaoCriacao] = useState<boolean>(false);
    const [criando, setCriando] = useState<boolean>(false);
    const [erroCriacao, setErroCriacao] = useState<string | null>(null);
    const [fazAutoavaliacao, setFazAutoavaliacao] = useState<boolean>(false);
    const [fazAvaliacaoPar, setFazAvaliacaoPar] = useState<boolean>(false);
    const [problemaId, setProblemaId] = useState<string>('');
    const [problemas, setProblemas] = useState<Problema[]>([]);

    const handleCloseDialog = () => {
        if (!criando) {
            setErroCriacao(null);
            setFazAutoavaliacao(false);
            setFazAvaliacaoPar(false);
            setSessaoCriacao(false);
        }
    };

    const handleCriarSessao = async () => {
        if (!problemaId || problemaId === '') {
            setErroCriacao("Por favor, selecione um problema.");
            return;
        }

        setErroCriacao(null);
        setCriando(true);

        try {
            const dataNow = new Date();
            const yyyy: number = dataNow.getFullYear();
            const mm: string = String(dataNow.getMonth() + 1).padStart(2, '0');
            const dd: string = String(dataNow.getDate()).padStart(2, '0');

            const dataFormatada: string = `${yyyy}-${mm}-${dd}`;

            // Adaptado para o novo SessaoRequest do service
            const novaSessao = await criarSessao({
                problema: problemaId, // Java espera "problema" no request DTO
                dataPlanejada: dataFormatada, // Atualizado de 'data' para 'dataPlanejada'
                status: 'EM_ANDAMENTO', // Formato Enum do Java
                autoavaliacao: fazAutoavaliacao,
                avaliacaoPares: fazAvaliacaoPar,
                observacaoGeral: '' // Lembre-se de adicionar isso no DTO do Java
            });

            setSessao(novaSessao);
            handleCloseDialog();
        } catch (error: any) {
            setErroCriacao(error.message || "Ocorreu um erro ao criar a sessão.");
        } finally {
            setCriando(false);
        }
    }

    useEffect(() => {
        // TODO: Implementar pegar sessão atual
    }, []);

    if (sessao) {
        return (
            <Box sx={{ minHeight: "100vh", backgroundColor: "#FFFFFF" }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', borderBottom: '1px solid #f0f0f0' }}>
                    <VerticalLogo height={28} width={130} />
                    <IconButton edge="end">
                        <MenuIcon sx={{ color: '#004d80' }} />
                    </IconButton>
                </Box>

                <Stack sx={{ maxWidth: "450px", margin: "0 auto", padding: "1rem", alignItems: "center" }}>
                    <Stack sx={{ width: "100%", alignItems: "center", position: "relative" }}>
                        <Header title="Sessão Atual" onBack={() => navigate(-1)} />
                    </Stack>

                    <SessaoHeader titulo='Sessão Aberta' data={sessao.dataPlanejada} hora='(horas)' onIniciarAvaliacao={() => { }} />

                </Stack>
            </Box>

        );
    } else return (
        <Box sx={{ minHeight: "100vh", backgroundColor: "#FFFFFF" }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', borderBottom: '1px solid #f0f0f0' }}>
                <VerticalLogo height={28} width={130} />
                <IconButton edge="end">
                    <MenuIcon sx={{ color: '#004d80' }} />
                </IconButton>
            </Box>

            <Stack sx={{ maxWidth: "450px", margin: "0 auto", padding: "1rem", alignItems: "center" }}>
                <Stack sx={{ width: "100%", alignItems: "center", position: "relative" }}>
                    <Header title="Sessão Atual" onBack={() => navigate(-1)} />
                </Stack>

                <Button
                    id="create-problem-button"
                    fullWidth
                    variant={"contained"}
                    color={"primary"}
                    startIcon={<Add />}
                    onClick={() => setSessaoCriacao(true)}
                    sx={{ maxWidth: "360px" }}
                >
                    <Typography
                        sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: 14, color: "white" }}
                    >
                        Abrir nova sessão
                    </Typography>
                </Button>
            </Stack>

            {/* Dialog de criar sessão */}
            <Dialog open={Boolean(sessaoCriacao)} fullWidth maxWidth="xs">
                <DialogTitle sx={{ fontWeight: 'bold' }}>Criar nova sessão</DialogTitle>
                <DialogContent>
                    {erroCriacao && <Alert severity="error" sx={{ mb: 2 }}>{erroCriacao}</Alert>}

                    <Stack direction="column" sx={{ mb: 2 }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Problema:</Typography>
                        <ProblemaDropdown problemas={problemas} value={problemaId} onChange={(id) => setProblemaId(id)} />
                    </Stack>

                    <Stack direction="column" sx={{ mb: 2 }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Habilitar Autoavaliação:</Typography>
                        <SwitchComponent checked={fazAutoavaliacao} onChange={(e) => setFazAutoavaliacao(e.target.checked)} />
                    </Stack>

                    <Stack direction="column" sx={{ mb: 2 }}>
                        <Typography sx={{ fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: 14, color: "text.secondary" }}>Habilitar Avaliação em Pares:</Typography>
                        <SwitchComponent checked={fazAvaliacaoPar} onChange={(e) => setFazAvaliacaoPar(e.target.checked)} />
                    </Stack>

                    <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 2, gap: 1 }}>
                        <Button onClick={handleCloseDialog}>Cancelar</Button>
                        <Button onClick={handleCriarSessao} color="primary" variant="contained">
                            {criando ? 'Salvando...' : 'Salvar'}
                        </Button>
                    </Stack>
                </DialogContent>
            </Dialog>

        </Box>
    );
}