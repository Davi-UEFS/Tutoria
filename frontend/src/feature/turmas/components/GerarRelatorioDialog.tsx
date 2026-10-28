import { useState, useEffect } from 'react';
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    FormControlLabel,
    MenuItem,
    Select,
    Stack,
    Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import { SwitchComponent } from '../../../shared/components/SwitchComponent';
import {
    relatorioService,
    type OpcoesRelatorio,
} from '../../../shared/services/relatorioService';
import { baixarArquivoRelatorio } from '../utils/relatorio';
import {
    buscarProblemasPorTurma,
    type Problema,
} from '../../../shared/services/problemasService';

interface GerarRelatorioDialogProps {
    open: boolean;
    onClose: () => void;
    turmaId: string;
}

const OPCOES_RELATORIO: {
    chave: keyof OpcoesRelatorio;
    rotulo: string;
    visivel: boolean;
}[] = [
    { chave: 'incluirPresenca', rotulo: 'Incluir presença', visivel: true },
    { chave: 'incluirDetalhes', rotulo: 'Incluir detalhes', visivel: true },
    { chave: 'incluirCargos', rotulo: 'Incluir cargos', visivel: false },
];

const rotuloSx = {
    color: '#71839d',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: 'uppercase',
} as const;

const seletorSx = {
    bgcolor: '#f8fafc',
    color: '#14243b',
    fontSize: 13,
};

export default function GerarRelatorioDialog({
                                                 open,
                                                 onClose,
                                                 turmaId,
                                             }: GerarRelatorioDialogProps) {
    const [opcoes, setOpcoes] = useState<OpcoesRelatorio>({
        incluirPresenca: true,
        incluirDetalhes: true,
        incluirCargos: false,
    });

    const [escopo, setEscopo] = useState<'turma' | 'problema'>('turma');
    const [problemaId, setProblemaId] = useState('');
    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [carregandoProblemas, setCarregandoProblemas] = useState(false);
    const [formato, setFormato] = useState<'xlsx' | 'pdf'>('xlsx');
    const [vazio, setVazio] = useState(false);
    const [gerando, setGerando] = useState(false);
    const [erro, setErro] = useState('');

    useEffect(() => {
        if (!open) {
            return;
        }

        let ativo = true;

        async function carregarProblemas() {
            setCarregandoProblemas(true);
            setErro('');

            try {
                const problemasDaTurma = await buscarProblemasPorTurma(turmaId);

                if (!ativo) {
                    return;
                }

                setProblemas(problemasDaTurma);
                setProblemaId(anterior => {
                    if (anterior && problemasDaTurma.some(problema => problema.id === anterior)) {
                        return anterior;
                    }

                    return problemasDaTurma[0]?.id ?? '';
                });
            } catch (error) {
                if (!ativo) {
                    return;
                }

                setProblemas([]);
                setProblemaId('');
                setErro(
                    error instanceof Error
                        ? error.message
                        : 'Não foi possível carregar os problemas da turma.',
                );
            } finally {
                if (ativo) {
                    setCarregandoProblemas(false);
                }
            }
        }

        carregarProblemas();

        return () => {
            ativo = false;
        };
    }, [open, turmaId]);

    function handleFechar() {
        if (gerando) {
            return;
        }

        setErro('');
        setVazio(false);
        onClose();
    }

    async function handleBaixar() {
        if (gerando) {
            return;
        }

        if (escopo === 'problema' && !problemaId) {
            setErro('Selecione um problema para gerar o relatório.');
            return;
        }

        setGerando(true);
        setErro('');
        setVazio(false);

        try {
            const arquivo = await relatorioService.gerar(turmaId, {
                formato,
                escopo,
                problemaId: escopo === 'problema' ? problemaId : undefined,
                incluirPresenca: opcoes.incluirPresenca,
                incluirCargos: opcoes.incluirCargos,
                incluirDetalhes: opcoes.incluirDetalhes,
            });

            if (arquivo === null) {
                setVazio(true);
                return;
            }

            baixarArquivoRelatorio(arquivo, turmaId, formato);
            onClose();
        } catch (error) {
            setErro(
                error instanceof Error
                    ? error.message
                    : 'Não foi possível gerar o relatório. Tente novamente.',
            );
        } finally {
            setGerando(false);
        }
    }

    return (
        <Dialog
            open={open}
            onClose={handleFechar}
            fullWidth
            maxWidth={false}
            aria-labelledby="relatorio-titulo"
            aria-describedby="relatorio-descricao"
            slotProps={{
                paper: {
                    sx: {
                        width: 360,
                        maxWidth: 'calc(100% - 32px)',
                        m: 2,
                        borderRadius: '18px',
                    },
                },
            }}
        >
            {vazio ? (
                <Box sx={{ textAlign: 'center', px: 3, py: 3 }}>
                    <Box
                        sx={{
                            bgcolor: '#fff1f2',
                            color: '#ef1744',
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            display: 'grid',
                            placeItems: 'center',
                            mx: 'auto',
                            mb: 1.5,
                        }}
                    >
                        <CloseRoundedIcon sx={{ fontSize: 30 }} />
                    </Box>

                    <DialogTitle
                        id="relatorio-titulo"
                        sx={{
                            p: 0,
                            color: '#14243b',
                            fontSize: 16,
                            fontWeight: 700,
                        }}
                    >
                        Relatório vazio
                    </DialogTitle>

                    <Typography
                        id="relatorio-descricao"
                        sx={{
                            color: '#71839d',
                            fontSize: 12,
                            mt: 1.5,
                            mb: 2,
                        }}
                    >
                        Nenhum dado encontrado para gerar o relatório.
                    </Typography>

                    <Button
                        variant="outlined"
                        onClick={handleFechar}
                        disabled={gerando}
                        sx={{
                            minWidth: 132,
                            color: '#14243b',
                            borderColor: '#e0e7f0',
                        }}
                    >
                        Voltar
                    </Button>
                </Box>
            ) : (
                <>
                    <DialogTitle
                        id="relatorio-titulo"
                        sx={{
                            color: 'primary.main',
                            fontSize: 20,
                            fontWeight: 700,
                            pb: 2,
                        }}
                    >
                        Gerar Relatório
                    </DialogTitle>

                    <DialogContent aria-busy={gerando}>
                        <Stack spacing={2}>
                            <FormControl fullWidth size="small">
                                <Typography
                                    id="relatorio-escopo"
                                    sx={{ ...rotuloSx, mb: 0.75 }}
                                >
                                    Escopo
                                </Typography>

                                <Select
                                    disabled={gerando}
                                    labelId="relatorio-escopo"
                                    value={escopo}
                                    onChange={(event) => {
                                        const valor = event.target.value;

                                        if (valor === 'turma' || valor === 'problema') {
                                            setEscopo(valor);
                                            setErro('');
                                        }
                                    }}
                                    sx={seletorSx}
                                >
                                    <MenuItem value="turma">Por turma</MenuItem>
                                    <MenuItem value="problema">Por problema</MenuItem>
                                </Select>
                            </FormControl>

                            {escopo === 'problema' && (
                                <FormControl fullWidth size="small">
                                    <Typography
                                        id="relatorio-problema"
                                        sx={{ ...rotuloSx, mb: 0.75 }}
                                    >
                                        Problema
                                    </Typography>

                                    <Select
                                        disabled={gerando || carregandoProblemas || problemas.length === 0}
                                        labelId="relatorio-problema"
                                        value={problemaId}
                                        displayEmpty
                                        onChange={(event) => {
                                            setProblemaId(event.target.value);
                                            setErro('');
                                        }}
                                        sx={seletorSx}
                                    >
                                        {carregandoProblemas && (
                                            <MenuItem value="" disabled>
                                                Carregando problemas...
                                            </MenuItem>
                                        )}

                                        {!carregandoProblemas && problemas.length === 0 && (
                                            <MenuItem value="" disabled>
                                                Nenhum problema encontrado
                                            </MenuItem>
                                        )}

                                        {problemas.map(problema => (
                                            <MenuItem key={problema.id} value={problema.id}>
                                                {problema.titulo}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            )}

                            <FormControl fullWidth size="small">
                                <Typography
                                    id="relatorio-formato"
                                    sx={{ ...rotuloSx, mb: 0.75 }}
                                >
                                    Formato
                                </Typography>

                                <Select
                                    disabled={gerando}
                                    labelId="relatorio-formato"
                                    value={formato}
                                    onChange={(event) => {
                                        const valor = event.target.value;

                                        if (valor === 'xlsx' || valor === 'pdf') {
                                            setFormato(valor);
                                            setErro('');
                                        }
                                    }}
                                    sx={seletorSx}
                                >
                                    <MenuItem value="xlsx">Excel (.xlsx)</MenuItem>
                                    <MenuItem value="pdf">PDF (.pdf)</MenuItem>
                                </Select>
                            </FormControl>

                        </Stack>

                        <Stack spacing={1.5} sx={{ mt: 2 }}>
                            {OPCOES_RELATORIO
                                .filter(({ visivel }) => visivel)
                                .map(({ chave, rotulo }) => (
                                    <FormControlLabel
                                        key={chave}
                                        label={rotulo}
                                        labelPlacement="start"
                                        disabled={gerando}
                                        sx={{
                                            m: 0,
                                            justifyContent: 'space-between',
                                            gap: 1,
                                            '& .MuiFormControlLabel-label': rotuloSx,
                                        }}
                                        control={
                                            <SwitchComponent
                                                disabled={gerando}
                                                checked={opcoes[chave]}
                                                onChange={(_, checked) => {
                                                    setOpcoes(anterior => ({
                                                        ...anterior,
                                                        [chave]: checked,
                                                    }));
                                                    setErro('');
                                                }}
                                            />
                                        }
                                    />
                                ))}
                        </Stack>

                        <Typography
                            id="relatorio-descricao"
                            sx={{
                                fontSize: 11,
                                color: '#71839d',
                                mt: 2,
                            }}
                        >
                            A funcionalidade de incluir cargos será implementada em breve.
                        </Typography>

                        {gerando && (
                            <Typography
                                role="status"
                                sx={{
                                    fontSize: 12,
                                    mt: 1.5,
                                    color: 'primary.main',
                                }}
                            >
                                Gerando relatório. Aguarde…
                            </Typography>
                        )}

                        {erro && (
                            <Alert severity="error" sx={{ mt: 1.5 }}>
                                {erro}
                            </Alert>
                        )}
                    </DialogContent>

                    <DialogActions
                        sx={{
                            px: 3,
                            pb: 2.5,
                            pt: 0,
                            gap: 0.5,
                            flexWrap: 'wrap',
                            rowGap: 1,
                        }}
                    >
                        <Button
                            variant="outlined"
                            onClick={handleFechar}
                            disabled={gerando}
                            sx={{
                                flex: 1,
                                color: '#14243b',
                                borderColor: '#e0e7f0',
                            }}
                        >
                            Cancelar
                        </Button>

                        <Button
                            variant="contained"
                            disableElevation
                            disabled={
                                gerando ||
                                carregandoProblemas ||
                                (escopo === 'problema' && !problemaId)
                            }
                            onClick={handleBaixar}
                            sx={{
                                flex: 1.3,
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {gerando ? 'Gerando…' : 'Baixar Relatório'}
                        </Button>
                    </DialogActions>
                </>
            )}
        </Dialog>
    );
}