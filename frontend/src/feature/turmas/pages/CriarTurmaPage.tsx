import React, { useState, useEffect } from 'react';
import {
    Box,
    Container,
    Paper,
    Typography,
    Grid,
    Button,
    Switch,
    Divider,
    TextField,
    Snackbar,
    Alert,
    CircularProgress,
} from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { FormulaNotasCard } from '../components/FormulaNotasCard';
import type { CriterioOption, ModeloOption, PesoKey, Pesos } from '../components/FormulaNotasCard';
import { textFieldSx } from '../components/textFieldSx';
import { turmaService, TurmaApiError } from '../../../shared/services/turmaService';
import type { CriterioConfigurado } from '../../../shared/services/turmaService';
import { modeloService } from '../../../shared/services/modeloService';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import RubricaDialog from '../../modelos/components/RubricaDialog';
import type { Rubrica } from '../../../shared/services/modeloService';

const SectionHeader: React.FC<{ number: string; title: string }> = ({ number, title }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Typography sx={{ fontWeight: 800, color: '#0066B3' }}>{number}</Typography>
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#333' }}>
            {title}
        </Typography>
    </Box>
);

export const CriarTurmaPage: React.FC = () => {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const editando = Boolean(turmaId);
    const [carregandoTurma, setCarregandoTurma] = useState(editando);
    const [turmaCarregada, setTurmaCarregada] = useState(false);
    // Estado para os modelos buscados da API
    const [modelosDisponiveis, setModelosDisponiveis] = useState<ModeloOption[]>([]);

    useEffect(() => {
        modeloService.listarModelos()
            .then((data) => setModelosDisponiveis(data as unknown as ModeloOption[]))
            .catch((err) => console.error('Erro ao carregar modelos estruturais:', err));
    }, []);

    // 1. Estados: Dados da Turma
    const [nomeTurma, setNomeTurma] = useState('');
    const [nomeDisciplina, setNomeDisciplina] = useState('');
    const [cargaHoraria, setCargaHoraria] = useState('');
    const [dataInicio, setDataInicio] = useState('');
    const [dataFim, setDataFim] = useState('');

    // Estados de Controle HTTP
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    // 3. Estados: Fórmula de Notas / Pesos (DTO exige: pesoTutor, pesoAutovaliacao, pesoAvaliacaoPares)
    const [modeloBase, setModeloBase] = useState('');
    const [modeloOriginalId, setModeloOriginalId] = useState<string | null>(null);
    const [configuracaoOriginal, setConfiguracaoOriginal] = useState<{
        criterios: CriterioConfigurado[];
        pesos: Pesos;
        rubricasCustomizadas: Record<string, Rubrica>;
    } | null>(null);
    const [criteriosConfigurados, setCriteriosConfigurados] = useState<CriterioConfigurado[]>([]);
    const [criterioComRubricaAberta, setCriterioComRubricaAberta] = useState<CriterioOption | null>(null);
    const [indiceCriterioAberto, setIndiceCriterioAberto] = useState(0);
    const [pesos, setPesos] = useState<Pesos>({
        assiduidade: 60,
        discussao: 20,
        contribuicao: 20,
        progresso: 0,
    });
    const [pesosAvaliacao, setPesosAvaliacao] = useState({
        tutor: 60,
        autoavaliacao: 20,
        pares: 20,
    });

    // Estrutura para armazenar rubricas customizadas mapeadas pelo ID do critério
    const [rubricasCustomizadas, setRubricasCustomizadas] = useState<Record<string, Rubrica>>({});

    // 4. Estado: Autoavaliação e Avaliação por Pares
    const [autoavaliacao, setAutoavaliacao] = useState(true);
    const [avaliacaoPares, setAvaliacaoPares] = useState(true);
    const [turmaAtiva, setTurmaAtiva] = useState(true);

    // Carrega os dados da turma e a configuração de avaliação ao editar
    useEffect(() => {
        if (!turmaId) return;

        let cancelado = false;
        setCarregandoTurma(true);
        Promise.all([turmaService.buscarPorId(turmaId), turmaService.buscarConfiguracaoAvaliacao(turmaId)])
            .then(([turma, configuracoes]) => {
                if (cancelado) return;
                setNomeTurma(turma.nome);
                setNomeDisciplina(turma.nomeDisciplina);
                setCargaHoraria(String(turma.cargaHoraria));
                setDataInicio(turma.dataInicioPeriodo);
                setDataFim(turma.dataFimPeriodo);
                const modeloId = turma.modeloId ?? null;
                setModeloOriginalId(modeloId);
                setModeloBase(modeloId ?? '');
                const pesosRecebidos = [
                    turma.pesoTutor,
                    turma.pesoAutovaliacao,
                    turma.pesoAvaliacaoPares,
                ];
                const pesosEmPercentual = pesosRecebidos.every((peso) => peso <= 1)
                    && Math.abs(pesosRecebidos.reduce((soma, peso) => soma + peso, 0) - 1) < 0.01;
                const converterPeso = (peso: number) => pesosEmPercentual ? peso * 100 : peso;
                const autoavaliacaoAtiva = turma.autoavaliacao;
                const avaliacaoParesAtiva = turma.avaliacaoPares;
                setPesosAvaliacao({
                    tutor: converterPeso(turma.pesoTutor),
                    autoavaliacao: autoavaliacaoAtiva ? converterPeso(turma.pesoAutovaliacao) : 0,
                    pares: avaliacaoParesAtiva ? converterPeso(turma.pesoAvaliacaoPares) : 0,
                });
                if (configuracoes.length > 0) {
                    const pesosConfigurados = Object.fromEntries(
                        configuracoes.map((criterio) => [criterio.criterioModeloId, criterio.peso])
                    );
                    setCriteriosConfigurados(configuracoes);
                    setPesos(pesosConfigurados);
                    setConfiguracaoOriginal({
                        criterios: configuracoes,
                        pesos: pesosConfigurados,
                        rubricasCustomizadas: {},
                    });
                } else {
                    const pesosIniciais = {
                        assiduidade: converterPeso(turma.pesoTutor),
                        discussao: converterPeso(turma.pesoAutovaliacao),
                        contribuicao: converterPeso(turma.pesoAvaliacaoPares),
                        progresso: 0,
                    };
                    setPesos(pesosIniciais);
                    setConfiguracaoOriginal({
                        criterios: [],
                        pesos: pesosIniciais,
                        rubricasCustomizadas: {},
                    });
                }
                setAutoavaliacao(autoavaliacaoAtiva);
                setAvaliacaoPares(avaliacaoParesAtiva);
                setTurmaAtiva(turma.ativa);
                setTurmaCarregada(true);
            })
            .catch((err: unknown) => {
                if (!cancelado) {
                    setErrorMessage(err instanceof Error ? err.message : 'Não foi possível carregar a turma.');
                }
            })
            .finally(() => {
                if (!cancelado) setCarregandoTurma(false);
            });

        return () => {
            cancelado = true;
        };
    }, [turmaId]);

    // Soma de pesos
    const somaPesos = Object.values(pesos).reduce(
        (soma, peso) => soma + Number(peso || 0),
        0
    );
    const somaPesosAvaliacao = Object.values(pesosAvaliacao).reduce(
        (soma, peso) => soma + Number(peso || 0),
        0
    );

    // A turma precisa ter uma fórmula definida: um modelo base escolhido ou
    // critérios já configurados (turma existente carregada na edição).
    const temFormula = Boolean(modeloBase) || criteriosConfigurados.length > 0;

    // Manipulação de Modelo Base e Pesos
    const handleModeloBaseChange = (modeloId: string, modeloSelecionado?: ModeloOption) => {
        // Ao sair do template original, preserva a configuração que estava sendo editada
        // para que o tutor possa recuperá-la caso decida voltar à seleção inicial.
        if (modeloOriginalId && modeloBase === modeloOriginalId && modeloId !== modeloOriginalId) {
            setConfiguracaoOriginal({
                criterios: criteriosConfigurados,
                pesos: { ...pesos },
                rubricasCustomizadas: { ...rubricasCustomizadas },
            });
        }

        setModeloBase(modeloId);

        // Reutiliza a configuração original da turma em vez de substituí-la pelos
        // pesos padrão do template quando o tutor volta a selecioná-lo.
        if (modeloOriginalId && modeloId === modeloOriginalId && configuracaoOriginal) {
            setCriteriosConfigurados(configuracaoOriginal.criterios);
            setPesos({ ...configuracaoOriginal.pesos });
            setRubricasCustomizadas({ ...configuracaoOriginal.rubricasCustomizadas });
            return;
        }

        if (modeloSelecionado && modeloSelecionado.criterios) {
            // Mapeia os pesos iniciais baseados nos critérios do modelo escolhido
            const novosPesos: Pesos = {};
            modeloSelecionado.criterios.forEach((c) => {
                novosPesos[c.id] = c.pesoPadrao;
            });
            setPesos(novosPesos);
            setCriteriosConfigurados([]);
            setRubricasCustomizadas({});
        } else {
            // Sem modelo: volta ao estado inicial (o envio fica bloqueado até escolher um modelo)
            setPesos({ assiduidade: 60, discussao: 20, contribuicao: 20, progresso: 0 });
            setCriteriosConfigurados([]);
            setRubricasCustomizadas({});
        }
    };

    const handleAlterarPeso = (chave: string, valor: number) => {
        setPesos((pesosAtuais) => ({ ...pesosAtuais, [chave as PesoKey]: valor }));
    };

    const criteriosParaExibicao: CriterioOption[] | undefined = criteriosConfigurados.length > 0
        ? criteriosConfigurados.map((criterio) => ({
            id: criterio.criterioModeloId,
            nome: criterio.nome,
            descricao: criterio.descricao,
            pesoPadrao: criterio.peso,
            rubrica: rubricaDasConfiguracoes(criterio),
        }))
        : undefined;

    const handleSalvarRubrica = (rubrica: Rubrica) => {
        if (!criterioComRubricaAberta) return;

        const criterioId = criterioComRubricaAberta.id;

        // Guarda/atualiza no dicionário rápido por ID (útil tanto para criação quanto para edição)
        setRubricasCustomizadas((anteriores) => ({
            ...anteriores,
            [criterioId]: rubrica,
        }));

        if (criteriosConfigurados.length > 0) {
            const descricoes = [rubrica.p0, rubrica.p25, rubrica.p50, rubrica.p75, rubrica.p100];
            setCriteriosConfigurados((atuais) =>
                atuais.map((criterio) =>
                    criterio.criterioModeloId === criterioId
                        ? {
                            ...criterio,
                            rubricas: criterio.rubricas.map((item, indice) => ({
                                ...item,
                                descricaoCustomizada: descricoes[indice] ?? item.descricaoCustomizada,
                            })),
                        }
                        : criterio
                )
            );
        }
    };

    // Submissão do Formulário para a API
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Impede criar ou editar sem uma fórmula de notas definida
        if (!temFormula) {
            setErrorMessage('Selecione um modelo base antes de continuar.');
            return;
        }

        if (somaPesosAvaliacao !== 100) {
            setErrorMessage('A soma dos pesos entre tutor, autoavaliação e pares deve ser exatamente igual a 100%.');
            return;
        }

        setLoading(true);
        setErrorMessage('');
        setFieldErrors({});

        // Tratamento e Sanitização da Carga Horária (Ex: "60h" -> 60)
        const cargaHorariaNumerica = parseInt(cargaHoraria.replace(/\D/g, ''), 10) || 0;

        const payload = {
            nome: nomeTurma,
            nomeDisciplina: nomeDisciplina || nomeTurma, // Caso não preenchido, replica nomeTurma
            dataInicioPeriodo: dataInicio,
            dataFimPeriodo: dataFim,
            cargaHoraria: cargaHorariaNumerica,
            professorId: null, // Omitido para professores logados
            modeloEstruturalId: modeloBase || null,
            // Sempre envia os pesos dos critérios: da configuração carregada (edição)
            // ou do modelo escolhido, com as rubricas customizadas quando houver.
            criteriosConfigurados: criteriosConfigurados.length > 0
                ? criteriosConfigurados.map((criterio) => ({
                    criterioModeloId: criterio.criterioModeloId,
                    peso: Number(pesos[criterio.criterioModeloId]),
                    ehBonus: false,
                    rubricas: criterio.rubricas,
                }))
                : Object.entries(pesos).map(([criterioModeloId, peso]) => {
                    const rubrica = rubricasCustomizadas[criterioModeloId];
                    return {
                        criterioModeloId,
                        peso: Number(peso),
                        ehBonus: false,
                        ...(rubrica && {
                            rubricas: [rubrica.p0, rubrica.p25, rubrica.p50, rubrica.p75, rubrica.p100].map(
                                (descricaoCustomizada, indice) => ({ nivelOrdem: indice + 1, descricaoCustomizada })
                            ),
                        }),
                    };
                }),
            // Os pesos da avaliação são independentes dos pesos dos critérios do modelo.
            pesoTutor: Number(pesosAvaliacao.tutor),
            pesoAutovaliacao: Number(pesosAvaliacao.autoavaliacao),
            pesoAvaliacaoPares: Number(pesosAvaliacao.pares),
            autoavaliacao,
            avaliacaoPares,
        };

        try {
            if (editando && turmaId) {
                await turmaService.atualizarTurma(turmaId, {
                    nome: payload.nome,
                    nomeDisciplina: payload.nomeDisciplina,
                    dataInicioPeriodo: payload.dataInicioPeriodo,
                    dataFimPeriodo: payload.dataFimPeriodo,
                    cargaHoraria: payload.cargaHoraria,
                    pesoTutor: payload.pesoTutor,
                    pesoAutovaliacao: payload.pesoAutovaliacao,
                    pesoAvaliacaoPares: payload.pesoAvaliacaoPares,
                    autoavaliacao: payload.autoavaliacao,
                    avaliacaoPares: payload.avaliacaoPares,
                    ativa: turmaAtiva,
                    criteriosConfigurados: payload.criteriosConfigurados,
                    modeloId: modeloBase || null,
                });
                navigate(`/turmas/${turmaId}`);
            } else {
                await turmaService.criarTurma(payload);
                navigate('/home-tutor');
            }
        } catch (err: unknown) {
            setErrorMessage(err instanceof Error ? err.message : 'Ocorreu um erro ao cadastrar a turma.');
            setFieldErrors(err instanceof TurmaApiError ? err.fieldErrors : {});
        } finally {
            setLoading(false);
        }
    };

    const limparErroCampo = (campo: string) => {
        setFieldErrors((errosAtuais) => {
            if (!errosAtuais[campo]) return errosAtuais;
            const novosErros = { ...errosAtuais };
            delete novosErros[campo];
            return novosErros;
        });
    };

    return (
        <Container
            maxWidth="md"
            sx={{
                width: '100%',
                px: { xs: 0, sm: 2 },
                py: { xs: 0, sm: 4 },
            }}
        >
            <Paper
                elevation={0}
                sx={{
                    width: '100%',
                    p: { xs: 2, sm: 5 },
                    borderRadius: { xs: 0, sm: 4 },
                    border: { xs: 'none', sm: '1px solid #E0E0E0' },
                    backgroundColor: '#FFFFFF',
                }}
            >
                <AppScreenHeader title={editando ? 'Editar turma' : 'Criar nova turma'} />

                <Divider sx={{ mb: 4, borderColor: '#E0E0E0' }} />

                {carregandoTurma ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                        <CircularProgress aria-label="Carregando turma" />
                    </Box>
                ) : editando && !turmaCarregada ? (
                    <Alert severity="error">
                        {errorMessage || 'Não foi possível carregar os dados da turma.'}
                        <Button onClick={() => navigate(-1)} sx={{ ml: 1 }}>Voltar</Button>
                    </Alert>
                ) : (
                    <form onSubmit={handleSubmit}>
                        {/* ================= 01. DADOS DA TURMA ================= */}
                        <Box sx={{ mb: 4 }}>
                            <SectionHeader number="01" title="Dados da Turma" />

                            <Grid container spacing={2}>
                                <Grid size={12}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#666' }}>
                                        NOME DA TURMA
                                    </Typography>
                                    <TextField
                                        required
                                        fullWidth
                                        variant="outlined"
                                        size="small"
                                        placeholder="EX: Turma 2026.1 - Algoritmos I"
                                        value={nomeTurma}
                                        onChange={(e) => {
                                            setNomeTurma(e.target.value);
                                            limparErroCampo('nome');
                                        }}
                                        error={Boolean(fieldErrors.nome)}
                                        helperText={fieldErrors.nome}
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#666' }}>
                                        NOME DA DISCIPLINA
                                    </Typography>
                                    <TextField
                                        required
                                        fullWidth
                                        size="small"
                                        placeholder="EX: Algoritmos e Programação I"
                                        value={nomeDisciplina}
                                        onChange={(e) => {
                                            setNomeDisciplina(e.target.value);
                                            limparErroCampo('nomeDisciplina');
                                        }}
                                        error={Boolean(fieldErrors.nomeDisciplina)}
                                        helperText={fieldErrors.nomeDisciplina}
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#666' }}>
                                        CARGA HORÁRIA (HORAS)
                                    </Typography>
                                    <TextField
                                        required
                                        fullWidth
                                        type="number"
                                        slotProps={{ htmlInput: { min: 1, step: 1 } }}
                                        size="small"
                                        placeholder="60"
                                        value={cargaHoraria}
                                        onChange={(e) => {
                                            const valor = e.target.value;
                                            if (valor === '' || Number(valor) >= 0) {
                                                setCargaHoraria(valor);
                                            }
                                            limparErroCampo('cargaHoraria');
                                        }}
                                        error={Boolean(fieldErrors.cargaHoraria)}
                                        helperText={fieldErrors.cargaHoraria}
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#666' }}>
                                        DATA DE INÍCIO
                                    </Typography>
                                    <TextField
                                        required
                                        type="date"
                                        fullWidth
                                        size="small"
                                        value={dataInicio}
                                        onChange={(e) => {
                                            setDataInicio(e.target.value);
                                            limparErroCampo('dataInicioPeriodo');
                                        }}
                                        error={Boolean(fieldErrors.dataInicioPeriodo)}
                                        helperText={fieldErrors.dataInicioPeriodo}
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#666' }}>
                                        DATA DE FIM
                                    </Typography>
                                    <TextField
                                        required
                                        type="date"
                                        fullWidth
                                        size="small"
                                        value={dataFim}
                                        onChange={(e) => {
                                            setDataFim(e.target.value);
                                            limparErroCampo('dataFimPeriodo');
                                        }}
                                        error={Boolean(fieldErrors.dataFimPeriodo)}
                                        helperText={fieldErrors.dataFimPeriodo}
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: '#F7FAFC' }]}
                                    />
                                </Grid>
                            </Grid>
                        </Box>

                        {/* ================= 02. FÓRMULA DE NOTAS ================= */}
                        <Box sx={{ mb: 4 }}>
                            <SectionHeader number="02" title="Fórmula de notas" />

                            <FormulaNotasCard
                                modeloBase={modeloBase}
                                pesos={pesos}
                                modelosDisponiveis={modelosDisponiveis}
                                onModeloBaseChange={handleModeloBaseChange}
                                onPesoChange={handleAlterarPeso}
                                criteriosExibidos={criteriosParaExibicao}
                                onEditarRubrica={(criterio, indice) => {
                                    setCriterioComRubricaAberta(criterio);
                                    setIndiceCriterioAberto(indice);
                                }}
                            />
                        </Box>

                        {/* ================= 03. AUTOAVALIAÇÃO E AVALIAÇÃO POR PARES ================= */}
                        <Box sx={{ mb: 4 }}>
                            <SectionHeader number="03" title="Autoavaliação e Avaliação por Pares" />

                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                Defina quanto cada fonte contribui para a nota final da sessão. Os pesos devem somar 100%.
                            </Typography>
                            <Grid container spacing={2} sx={{ mb: 2 }}>
                                {([
                                    ['tutor', 'Tutor'],
                                    ['autoavaliacao', 'Autoavaliação'],
                                    ['pares', 'Pares'],
                                ] as const).map(([chave, rotulo]) => (
                                    <Grid size={{ xs: 12, sm: 4 }} key={chave}>
                                        <TextField
                                            fullWidth
                                            size="small"
                                            type="number"
                                            label={`${rotulo} (%)`}
                                            value={pesosAvaliacao[chave]}
                                            disabled={(chave === 'autoavaliacao' && !autoavaliacao)
                                                || (chave === 'pares' && !avaliacaoPares)}
                                            onChange={(e) => {
                                                const valor = e.target.value === '' ? 0 : Number(e.target.value);
                                                if (Number.isFinite(valor) && valor >= 0 && valor <= 100) {
                                                    setPesosAvaliacao((atuais) => ({ ...atuais, [chave]: valor }));
                                                }
                                            }}
                                            slotProps={{ htmlInput: { min: 0, max: 100, step: 'any' } }}
                                            sx={[textFieldSx, { bgcolor: '#F7FAFC' }]}
                                        />
                                    </Grid>
                                ))}
                            </Grid>
                            <Typography
                                variant="body2"
                                sx={{
                                    fontWeight: 700,
                                    color: somaPesosAvaliacao === 100 ? '#15803D' : '#B91C1C',
                                    mb: 2,
                                }}
                            >
                                Soma dos pesos da avaliação: {somaPesosAvaliacao}%
                            </Typography>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                <Typography variant="body1" sx={{ fontWeight: 700, color: '#1B2A4A' }}>
                                    Autoavaliação Pessoal
                                </Typography>
                                <Switch
                                    checked={autoavaliacao}
                                    onChange={(e) => {
                                        const ativa = e.target.checked;
                                        setAutoavaliacao(ativa);
                                        if (!ativa) {
                                            setPesosAvaliacao((atuais) => ({ ...atuais, autoavaliacao: 0 }));
                                        }
                                    }}
                                    color="primary"
                                />
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="body1" sx={{ fontWeight: 700, color: '#1B2A4A' }}>
                                    Avaliação por Pares
                                </Typography>
                                <Switch
                                    checked={avaliacaoPares}
                                    onChange={(e) => {
                                        const ativa = e.target.checked;
                                        setAvaliacaoPares(ativa);
                                        if (!ativa) {
                                            setPesosAvaliacao((atuais) => ({ ...atuais, pares: 0 }));
                                        }
                                    }}
                                    color="primary"
                                />
                            </Box>
                        </Box>

                        {/* ================= BOTÕES DE AÇÃO ================= */}
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 5 }}>
                            <Button
                                variant="outlined"
                                onClick={() => navigate(-1)}
                                disabled={loading}
                                sx={{
                                    borderRadius: 2,
                                    px: 4,
                                    py: 1,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: '#0066B3',
                                    color: '#0066B3',
                                }}
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="submit"
                                variant="contained"
                                // Bloqueado sem fórmula definida (modelo base ou critérios já configurados)
                                disabled={!temFormula || somaPesosAvaliacao !== 100 || (somaPesos !== 0 && somaPesos !== 100) || loading}
                                sx={{
                                    borderRadius: 2,
                                    px: 4,
                                    py: 1,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    backgroundColor: '#0066B3',
                                }}
                            >
                                {loading ? <CircularProgress size={24} color="inherit" /> : (editando ? 'Salvar alterações' : 'Criar')}
                            </Button>
                        </Box>
                    </form>
                )}
            </Paper>

            <RubricaDialog
                open={Boolean(criterioComRubricaAberta)}
                criterioNumero={indiceCriterioAberto + 1}
                criterioNome={criterioComRubricaAberta?.nome ?? ''}
                rubricaAtual={
                    criterioComRubricaAberta
                        ? rubricasCustomizadas[criterioComRubricaAberta.id] ?? criterioComRubricaAberta.rubrica
                        : undefined
                }
                onSalvar={handleSalvarRubrica}
                onClose={() => setCriterioComRubricaAberta(null)}
            />

            {/* Feedback de Erro */}
            <Snackbar
                open={Boolean(errorMessage)}
                autoHideDuration={6000}
                onClose={() => setErrorMessage('')}
            >
                <Alert severity="error" onClose={() => setErrorMessage('')}>
                    {errorMessage}
                </Alert>
            </Snackbar>
        </Container>
    );
};

function rubricaDasConfiguracoes(criterio: CriterioConfigurado): Rubrica | undefined {
    if (criterio.rubricas.length !== 5) return undefined;
    const porNivel = new Map(criterio.rubricas.map((rubrica) => [rubrica.nivelOrdem, rubrica.descricaoCustomizada]));
    return {
        p0: porNivel.get(1) ?? '',
        p25: porNivel.get(2) ?? '',
        p50: porNivel.get(3) ?? '',
        p75: porNivel.get(4) ?? '',
        p100: porNivel.get(5) ?? '',
    };
}
