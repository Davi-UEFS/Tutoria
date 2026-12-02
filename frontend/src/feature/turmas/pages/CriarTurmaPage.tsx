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
import { useQueryClient } from '@tanstack/react-query';
import { FormulaNotasCard } from '../components/FormulaNotasCard';
import type { CriterioOption, ModeloOption, PesoKey, Pesos } from '../components/FormulaNotasCard';
import { textFieldSx } from '../components/textFieldSx';
import { TurmaApiError } from '../../../shared/services/turmaService';
import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { useBuscarConfiguracaoAvaliacao } from '../../../shared/hooks/query/useBuscarConfiguracaoAvaliacao';
import { useCriarTurma } from '../../../shared/hooks/create/useCriarTurma';
import { useAtualizarTurma } from '../../../shared/hooks/update/useAtualizarTurma';
import type { CriterioConfigurado } from '../../../shared/services/turmaService';
import { modeloService } from '../../../shared/services/modeloService';
import AppScreenHeader from '../../../shared/components/AppScreenHeader';
import RubricaDialog from '../../modelos/components/RubricaDialog';
import type { Rubrica } from '../../../shared/services/modeloService';

const SectionHeader: React.FC<{ number: string; title: string }> = ({ number, title }) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Typography sx={{ fontWeight: 800, color: 'var(--tutoria-link, #0066B3)' }}>{number}</Typography>
        <Typography variant="h6" sx={{ fontWeight: 800, color: 'var(--tutoria-texto, #333)' }}>
            {title}
        </Typography>
    </Box>
);

export const CriarTurmaPage: React.FC = () => {
    const navigate = useNavigate();
    const { turmaId } = useParams<{ turmaId: string }>();
    const queryClient = useQueryClient();
    const editando = Boolean(turmaId);

    // Hooks do TanStack Query para busca de dados
    const { data: turmaData, isLoading: carregandoTurma, error: erroTurma } = useBuscarTurmaPorId(turmaId!);
    const { data: configuracoesData, isLoading: carregandoConfiguracoes } = useBuscarConfiguracaoAvaliacao(turmaId!);
    
    // Hooks de Mutação
    const criarTurmaMutation = useCriarTurma();
    const atualizarTurmaMutation = useAtualizarTurma();

    // Modelos estruturais disponíveis
    const [modelosDisponiveis, setModelosDisponiveis] = useState<ModeloOption[]>([]);

    useEffect(() => {
        modeloService.listarModelos()
            .then((data) => setModelosDisponiveis(data as unknown as ModeloOption[]))
            .catch((err) => console.error('Erro ao carregar modelos estruturais:', err));
    }, []);

    // Estados locais controlados do formulário
    const [nomeTurma, setNomeTurma] = useState('');
    const [nomeDisciplina, setNomeDisciplina] = useState('');
    const [cargaHoraria, setCargaHoraria] = useState('');
    const [dataInicio, setDataInicio] = useState('');
    const [dataFim, setDataFim] = useState('');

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

    const [rubricasCustomizadas, setRubricasCustomizadas] = useState<Record<string, Rubrica>>({});

    const [autoavaliacao, setAutoavaliacao] = useState(true);
    const [avaliacaoPares, setAvaliacaoPares] = useState(true);
    const [turmaAtiva, setTurmaAtiva] = useState(true);
    const [bonusPapelMaximo, setBonusPapelMaximo] = useState('1');

    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    // Sincroniza os dados da turma carregados via Query com o estado local do formulário
    useEffect(() => {
        if (!turmaData) return;

        setNomeTurma(turmaData.nome || '');
        setNomeDisciplina(turmaData.nomeDisciplina || '');
        setCargaHoraria(turmaData.cargaHoraria ? String(turmaData.cargaHoraria) : '');
        setDataInicio(turmaData.dataInicioPeriodo || '');
        setDataFim(turmaData.dataFimPeriodo || '');

        const modeloId = turmaData.modeloId ?? null;
        setModeloOriginalId(modeloId);
        setModeloBase(modeloId ?? '');

        const pesosRecebidos = [
            turmaData.pesoTutor,
            turmaData.pesoAutovaliacao,
            turmaData.pesoAvaliacaoPares,
        ];
        const pesosEmPercentual = pesosRecebidos.every((peso) => peso <= 1)
            && Math.abs(pesosRecebidos.reduce((soma, peso) => soma + peso, 0) - 1) < 0.01;
        const converterPeso = (peso: number) => pesosEmPercentual ? peso * 100 : peso;

        const autoAtiva = turmaData.autoavaliacao;
        const paresAtiva = turmaData.avaliacaoPares;

        setAutoavaliacao(autoAtiva);
        setAvaliacaoPares(paresAtiva);
        setTurmaAtiva(turmaData.ativa);
        setBonusPapelMaximo(String(turmaData.bonusPapelMaximo ?? 1));

        setPesosAvaliacao({
            tutor: converterPeso(turmaData.pesoTutor),
            autoavaliacao: autoAtiva ? converterPeso(turmaData.pesoAutovaliacao) : 0,
            pares: paresAtiva ? converterPeso(turmaData.pesoAvaliacaoPares) : 0,
        });
    }, [turmaData]);

    // Sincroniza as configurações de avaliação carregadas via Query
    useEffect(() => {
        if (!configuracoesData) return;

        if (configuracoesData.length > 0) {
            const pesosConfigurados = Object.fromEntries(
                configuracoesData.map((criterio) => [criterio.criterioModeloId, criterio.peso])
            );
            setCriteriosConfigurados(configuracoesData);
            setPesos(pesosConfigurados);
            setConfiguracaoOriginal({
                criterios: configuracoesData,
                pesos: pesosConfigurados,
                rubricasCustomizadas: {},
            });
        }
    }, [configuracoesData]);

    const somaPesos = Object.values(pesos).reduce((soma, peso) => soma + Number(peso || 0), 0);
    const somaPesosAvaliacao = Object.values(pesosAvaliacao).reduce((soma, peso) => soma + Number(peso || 0), 0);

    const temFormula = Boolean(modeloBase) || criteriosConfigurados.length > 0;

    const handleModeloBaseChange = (modeloId: string, modeloSelecionado?: ModeloOption) => {
        if (modeloOriginalId && modeloBase === modeloOriginalId && modeloId !== modeloOriginalId) {
            setConfiguracaoOriginal({
                criterios: criteriosConfigurados,
                pesos: { ...pesos },
                rubricasCustomizadas: { ...rubricasCustomizadas },
            });
        }

        setModeloBase(modeloId);

        if (modeloOriginalId && modeloId === modeloOriginalId && configuracaoOriginal) {
            setCriteriosConfigurados(configuracaoOriginal.criterios);
            setPesos({ ...configuracaoOriginal.pesos });
            setRubricasCustomizadas({ ...configuracaoOriginal.rubricasCustomizadas });
            return;
        }

        if (modeloSelecionado && modeloSelecionado.criterios) {
            const novosPesos: Pesos = {};
            modeloSelecionado.criterios.forEach((c) => {
                novosPesos[c.id] = c.pesoPadrao;
            });
            setPesos(novosPesos);
            setCriteriosConfigurados([]);
            setRubricasCustomizadas({});
        } else {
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!temFormula) {
            setErrorMessage('Selecione um modelo base antes de continuar.');
            return;
        }

        if (somaPesosAvaliacao !== 100) {
            setErrorMessage('A soma dos pesos entre tutor, autoavaliação e pares deve ser exatamente igual a 100%.');
            return;
        }

        const bonusNumerico = Number(bonusPapelMaximo);
        if (!Number.isFinite(bonusNumerico) || bonusNumerico < 0 || bonusNumerico > 2) {
            setErrorMessage('O bônus máximo por papel deve estar entre 0 e 2 pontos.');
            return;
        }

        setErrorMessage(null);
        setFieldErrors({});

        const cargaHorariaNumerica = parseInt(cargaHoraria.replace(/\D/g, ''), 10) || 0;

        const payload = {
            nome: nomeTurma,
            nomeDisciplina: nomeDisciplina || nomeTurma,
            dataInicioPeriodo: dataInicio,
            dataFimPeriodo: dataFim,
            cargaHoraria: cargaHorariaNumerica,
            professorId: null,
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
            pesoTutor: Number(pesosAvaliacao.tutor),
            pesoAutovaliacao: Number(pesosAvaliacao.autoavaliacao),
            pesoAvaliacaoPares: Number(pesosAvaliacao.pares),
            bonusPapelMaximo: bonusNumerico,
            autoavaliacao,
            avaliacaoPares,
        };

        try {
            if (editando && turmaId) {
                await atualizarTurmaMutation.mutateAsync({
                    id: turmaId,
                    dados: {
                        ...payload,
                        modeloId: modeloBase || null,
                        ativa: turmaAtiva,
                    },
                });
                await queryClient.invalidateQueries({ queryKey: ['turma', turmaId] });
                navigate(`/turmas/${turmaId}`);
            } else {
                await criarTurmaMutation.mutateAsync({
                    ...payload,
                    modeloEstruturalId: modeloBase || null,
                });
                await queryClient.invalidateQueries({ queryKey: ['turmas'] });
                navigate('/home-tutor');
            }
        } catch (err: unknown) {
            setErrorMessage(err instanceof Error ? err.message : 'Ocorreu um erro ao cadastrar a turma.');
            if (err instanceof TurmaApiError) {
                setFieldErrors(err.fieldErrors);
            }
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

    const carregando = carregandoTurma || carregandoConfiguracoes;
    const salvando = criarTurmaMutation.isPending || atualizarTurmaMutation.isPending;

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
                    border: { xs: 'none', sm: '1px solid var(--tutoria-borda, #E0E0E0)' },
                    backgroundColor: 'var(--tutoria-painel, #FFFFFF)',
                }}
            >
                <AppScreenHeader title={editando ? 'Editar turma' : 'Criar nova turma'} />

                <Divider sx={{ mb: 4, borderColor: 'var(--tutoria-borda, #E0E0E0)' }} />

                {carregando ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                        <CircularProgress aria-label="Carregando turma" />
                    </Box>
                ) : editando && erroTurma ? (
                    <Alert severity="error">
                        {erroTurma instanceof Error ? erroTurma.message : 'Não foi possível carregar os dados da turma.'}
                        <Button onClick={() => navigate(-1)} sx={{ ml: 1 }}>Voltar</Button>
                    </Alert>
                ) : (
                    <form onSubmit={handleSubmit}>
                        {/* 01. DADOS DA TURMA */}
                        <Box sx={{ mb: 4 }}>
                            <SectionHeader number="01" title="Dados da Turma" />

                            <Grid container spacing={2}>
                                <Grid size={12}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #666)' }}>
                                        NOME DA TURMA
                                    </Typography>
                                    <TextField
                                        required
                                        fullWidth
                                        variant="outlined"
                                        size="small"
                                        placeholder="EXA 616 - T01"
                                        value={nomeTurma}
                                        onChange={(e) => {
                                            setNomeTurma(e.target.value);
                                            limparErroCampo('nome');
                                        }}
                                        error={Boolean(fieldErrors.nome)}
                                        helperText={fieldErrors.nome}
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #666)' }}>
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
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #666)' }}>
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
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #666)' }}>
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
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #666)' }}>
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
                                        sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                                    />
                                </Grid>
                            </Grid>
                        </Box>

                        {/* 02. FÓRMULA DE NOTAS */}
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

                            <Divider sx={{ my: 3 }} />
                            <Paper
                                variant="outlined"
                                sx={{
                                    display: 'grid',
                                    gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 150px' },
                                    gap: 2,
                                    alignItems: 'center',
                                    p: 2,
                                    borderRadius: 2,
                                    bgcolor: 'background.paper',
                                    borderColor: 'divider',
                                }}
                            >
                                <Box>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main' }}>
                                        Bônus por desempenho no papel
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Aplicado a alunos com papel na sessão. As rubricas já vêm prontas e a nota
                                        permanece limitada a 10.
                                    </Typography>
                                </Box>
                                <TextField
                                    fullWidth
                                    label="Máximo (pontos)"
                                    type="number"
                                    size="small"
                                    value={bonusPapelMaximo}
                                    onChange={(event) => setBonusPapelMaximo(event.target.value)}
                                    slotProps={{ htmlInput: { min: 0, max: 2, step: 0.25 } }}
                                    sx={[textFieldSx, { bgcolor: 'var(--tutoria-painel, #FFF)' }]}
                                />
                            </Paper>
                        </Box>

                        {/* 03. AUTOAVALIAÇÃO E AVALIAÇÃO POR PARES */}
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
                                            sx={[textFieldSx, { bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                                        />
                                    </Grid>
                                ))}
                            </Grid>
                            <Typography
                                variant="body2"
                                sx={{
                                    fontWeight: 700,
                                    color: somaPesosAvaliacao === 100 ? 'var(--tutoria-texto-sucesso, #15803D)' : 'var(--tutoria-texto-erro, #B91C1C)',
                                    mb: 2,
                                }}
                            >
                                Soma dos pesos da avaliação: {somaPesosAvaliacao}%
                            </Typography>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                <Typography variant="body1" sx={{ fontWeight: 700, color: 'var(--tutoria-texto, #1B2A4A)' }}>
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
                                <Typography variant="body1" sx={{ fontWeight: 700, color: 'var(--tutoria-texto, #1B2A4A)' }}>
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

                        {/* BOTÕES DE AÇÃO */}
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 5 }}>
                            <Button
                                variant="outlined"
                                onClick={() => navigate(-1)}
                                disabled={salvando}
                                sx={{
                                    borderRadius: 2,
                                    px: 4,
                                    py: 1,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderColor: 'var(--tutoria-link, #0066B3)',
                                    color: 'var(--tutoria-link, #0066B3)',
                                }}
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="submit"
                                variant="contained"
                                disabled={!temFormula || somaPesosAvaliacao !== 100 || (somaPesos !== 0 && somaPesos !== 100) || salvando}
                                sx={{
                                    borderRadius: 2,
                                    px: 4,
                                    py: 1,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    backgroundColor: 'var(--tutoria-botao-primario, #0066B3)',
                                    color: '#FFFFFF',
                                }}
                            >
                                {salvando ? <CircularProgress size={24} color="inherit" /> : (editando ? 'Salvar alterações' : 'Criar')}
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

            <Snackbar
                open={Boolean(errorMessage)}
                autoHideDuration={6000}
                onClose={() => setErrorMessage(null)}
            >
                <Alert severity="error" onClose={() => setErrorMessage(null)}>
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
