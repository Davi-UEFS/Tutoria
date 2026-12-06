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
import {
    listarTodasSessoesPorTurma,
    type Sessao,
} from '../../../shared/services/sessaoService';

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
    color: 'var(--tutoria-texto-secundario, #71839d)',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: 'uppercase',
} as const;

const seletorSx = {
    bgcolor: 'var(--tutoria-superficie-sutil, #f8fafc)',
    color: 'var(--tutoria-texto, #14243b)',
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

    const [escopo, setEscopo] = useState<'turma' | 'problema' | 'sessao'>('turma');
    const [problemaId, setProblemaId] = useState('');
    const [problemas, setProblemas] = useState<Problema[]>([]);
    const [carregandoProblemas, setCarregandoProblemas] = useState(false);
    const [sessaoId, setSessaoId] = useState('');
    const [sessoes, setSessoes] = useState<Sessao[]>([]);
    const [carregandoSessoes, setCarregandoSessoes] = useState(false);
    const [erroSessoes, setErroSessoes] = useState('');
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

    useEffect(() => {
        if (!open || escopo !== 'sessao') {
            return;
        }

        let ativo = true;
        setCarregandoSessoes(true);
        setErroSessoes('');

        listarTodasSessoesPorTurma(turmaId)
            .then(resultado => {
                if (!ativo) {
                    return;
                }

                const sessoesConcluidas = resultado.filter(sessao => sessao.status === 'CONCLUIDA');
                setSessoes(sessoesConcluidas);
                setSessaoId(atual => sessoesConcluidas.some(sessao => sessao.id === atual)
                    ? atual
                    : sessoesConcluidas[0]?.id ?? '');
            })
            .catch(error => {
                if (!ativo) {
                    return;
                }

                setSessoes([]);
                setSessaoId('');
                setErroSessoes(error instanceof Error
                    ? error.message
                    : 'Não foi possível carregar as sessões concluídas da turma.');
            })
            .finally(() => {
                if (ativo) {
                    setCarregandoSessoes(false);
                }
            });

        return () => {
            ativo = false;
        };
    }, [escopo, open, turmaId]);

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

        if (escopo === 'sessao' && !sessaoId) {
            setErro('Selecione uma sessão concluída para gerar o relatório.');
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
                sessaoId: escopo === 'sessao' ? sessaoId : undefined,
                incluirPresenca: opcoes.incluirPresenca,
                incluirCargos: opcoes.incluirCargos,
                incluirDetalhes: opcoes.incluirDetalhes,
            });

            if (arquivo === null) {
                setVazio(true);
                return;
            }

            baixarArquivoRelatorio(
                arquivo,
                escopo === 'sessao' ? sessaoId : turmaId,
                formato,
                escopo === 'sessao' ? 'sessao' : 'turma',
            );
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
            maxWidth="xs"
            aria-labelledby="relatorio-titulo"
            aria-describedby={vazio ? 'relatorio-descricao' : undefined}
        >
            {vazio ? (
                <Box sx={{ textAlign: 'center', px: { xs: 2.5, sm: 3 }, py: 3 }}>
                    <Box
                        sx={{
                            bgcolor: 'var(--tutoria-fundo-erro, #fff1f2)',
                            color: 'var(--tutoria-texto-erro, #ef1744)',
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
                            color: 'var(--tutoria-texto, #14243b)',
                            fontSize: 18,
                            fontWeight: 700,
                        }}
                    >
                        Relatório vazio
                    </DialogTitle>

                    <Typography
                        id="relatorio-descricao"
                        sx={{
                            color: 'var(--tutoria-texto-secundario, #71839d)',
                            fontSize: 13,
                            mt: 1,
                            mb: 2.5,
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
                            color: 'var(--tutoria-texto, #14243b)',
                            borderColor: 'var(--tutoria-borda, #e0e7f0)',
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

                                        if (valor === 'turma' || valor === 'problema' || valor === 'sessao') {
                                            setEscopo(valor);
                                            setErro('');
                                        }
                                    }}
                                    sx={seletorSx}
                                >
                                    <MenuItem value="turma">Por turma</MenuItem>
                                    <MenuItem value="problema">Por problema</MenuItem>
                                    <MenuItem value="sessao">Por sessão</MenuItem>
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

                            {escopo === 'sessao' && (
                                <FormControl fullWidth size="small">
                                    <Typography
                                        id="relatorio-sessao"
                                        sx={{ ...rotuloSx, mb: 0.75 }}
                                    >
                                        Sessão concluída
                                    </Typography>

                                    <Select
                                        disabled={gerando || carregandoSessoes || sessoes.length === 0}
                                        labelId="relatorio-sessao"
                                        value={sessaoId}
                                        displayEmpty
                                        onChange={(event) => {
                                            setSessaoId(event.target.value);
                                            setErro('');
                                        }}
                                        sx={seletorSx}
                                    >
                                        {carregandoSessoes && (
                                            <MenuItem value="" disabled>
                                                Carregando sessões...
                                            </MenuItem>
                                        )}

                                        {!carregandoSessoes && !erroSessoes && sessoes.length === 0 && (
                                            <MenuItem value="" disabled>
                                                Nenhuma sessão concluída
                                            </MenuItem>
                                        )}

                                        {sessoes.map(sessao => {
                                            const problema = problemas.find(item => item.id === sessao.problemaId);
                                            const data = sessao.dataPlanejada.slice(0, 10).split('-').reverse().join('/');
                                            return (
                                                <MenuItem key={sessao.id} value={sessao.id}>
                                                    {problema?.titulo ?? 'Sessão'} — {data}
                                                </MenuItem>
                                            );
                                        })}
                                    </Select>
                                    {erroSessoes && (
                                        <Alert severity="error" sx={{ mt: 1 }}>
                                            {erroSessoes}
                                        </Alert>
                                    )}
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
                            gap: 1.5,
                            flexDirection: { xs: 'column-reverse', sm: 'row' },
                            '& > button': {
                                width: { xs: '100%', sm: 'auto' },
                            },
                        }}
                    >
                        <Button
                            variant="outlined"
                            onClick={handleFechar}
                            disabled={gerando}
                            sx={{
                                flex: { sm: 1 },
                                color: 'var(--tutoria-texto, #14243b)',
                                borderColor: 'var(--tutoria-borda, #e0e7f0)',
                            }}
                        >
                            Cancelar
                        </Button>

                        <Button
                            variant="contained"
                            disableElevation
                            disabled={
                                gerando ||
                                (escopo === 'problema' && (carregandoProblemas || !problemaId)) ||
                                (escopo === 'sessao' && (carregandoSessoes || Boolean(erroSessoes) || !sessaoId))
                            }
                            onClick={handleBaixar}
                            sx={{
                                flex: { sm: 1.3 },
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
