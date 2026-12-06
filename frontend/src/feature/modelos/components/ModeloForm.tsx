import { useState, useEffect } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
    Stack,
    TextField,
    Button,
    Typography,
    Box,
    Chip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RubricaDialog from './RubricaDialog';
import CriterioCard, { type CriterioFormState } from './CriterioCard';
import type { Criterio, Rubrica } from '../../../shared/services/modeloService';

export interface ModeloFormData {
    nome: string;
    codigoDisciplina: string;
    criterios: Criterio[];
}

interface ModeloFormProps {
    initialData?: ModeloFormData;
    onSubmit: (data: ModeloFormData) => void;
    isSubmitting?: boolean;
    submitButtonLabel?: string;
}

const placeholderStyle = {
    htmlInput: {
        sx: {
            '&::placeholder': {
                color: 'grey.400',
                opacity: 1,
            },
        },
    },
};

export default function ModeloForm({
    initialData,
    onSubmit,
    isSubmitting = false,
    submitButtonLabel = 'Cadastrar e continuar'
}: ModeloFormProps) {
    const [nome, setNome] = useState<string>(initialData?.nome || '');
    const [codigoDisciplina, setCodigoDisciplina] = useState<string>(initialData?.codigoDisciplina || '');

    const [criterios, setCriterios] = useState<CriterioFormState[]>(
        initialData?.criterios.map((c, idx) => ({
            id: c.id || String(idx + 1),
            nome: c.nome,
            pesoPadrao: c.pesoPadrao,
            descricao: c.descricao,
            rubrica: c.rubrica
        })) || [
            {
                id: '1',
                nome: '',
                pesoPadrao: 50,
                descricao: '',
                rubrica: undefined
            }
        ]
    );

    useEffect(() => {
        if (initialData) {
            setNome(initialData.nome || '');
            setCodigoDisciplina(initialData.codigoDisciplina || '');
            if (initialData.criterios?.length > 0) {
                setCriterios(
                    initialData.criterios.map((c, idx) => ({
                        id: c.id || String(idx + 1),
                        nome: c.nome,
                        pesoPadrao: c.pesoPadrao,
                        descricao: c.descricao,
                        rubrica: c.rubrica
                    }))
                );
            }
        }
    }, [initialData]);

    const [errors, setErrors] = useState({
        nome: '',
        codigoDisciplina: '',
        criterios: ''
    });

    const [indiceRubrica, setIndiceRubrica] = useState<number | null>(null);
    const [indiceExclusao, setIndiceExclusao] = useState<number | null>(null);

    // Soma atual dos pesos para conferência de 100%
    const somaPesos = criterios.reduce((total, c) => total + Number(c.pesoPadrao || 0), 0);

    const handleAdicionarCriterio = () => {
        setCriterios((prev) => [
            ...prev,
            {
                id: Date.now().toString(),
                nome: '',
                pesoPadrao: '',
                descricao: '',
                rubrica: undefined
            }
        ]);
    };

    const handleConfirmarExclusao = () => {
        if (indiceExclusao !== null) {
            setCriterios((prev) => prev.filter((_, idx) => idx !== indiceExclusao));
            setIndiceExclusao(null);
            setErrors((prev) => ({ ...prev, criterios: '' }));
        }
    };

    const handleAtualizarCriterio = (index: number, campo: keyof CriterioFormState, valor: unknown) => {
        setCriterios((prev) => {
            const novos = [...prev];
            novos[index] = { ...novos[index], [campo]: valor };
            return novos;
        });
        setErrors((prev) => ({ ...prev, criterios: '' }));
    };

    const handleSalvarRubrica = (rubrica: Rubrica) => {
        if (indiceRubrica !== null) {
            handleAtualizarCriterio(indiceRubrica, 'rubrica', rubrica);
        }
    };

    const validate = (): boolean => {
        const newErrors = { nome: '', codigoDisciplina: '', criterios: '' };
        let isValid = true;

        if (!nome.trim()) {
            newErrors.nome = 'O nome do modelo é obrigatório.';
            isValid = false;
        }

        if (!codigoDisciplina.trim()) {
            newErrors.codigoDisciplina = 'O código da disciplina é obrigatório.';
            isValid = false;
        }

        const criterioIncompleto = criterios.some(
            (c) =>
                !c.nome.trim() ||
                !c.descricao.trim() ||
                c.pesoPadrao === '' ||
                !c.rubrica ||
                !c.rubrica.p0.trim() ||
                !c.rubrica.p25.trim() ||
                !c.rubrica.p50.trim() ||
                !c.rubrica.p75.trim() ||
                !c.rubrica.p100.trim()
        );
        if (criterioIncompleto) {
            newErrors.criterios = 'Todos os critérios devem ter nome, descrição, peso e as cinco rubricas preenchidos.';
            isValid = false;
        } else if (somaPesos !== 100) {
            newErrors.criterios = `A soma dos pesos dos critérios deve ser exatamente 100% (atual: ${somaPesos}%).`;
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (validate()) {
            const criteriosFormatados: Criterio[] = criterios.map((c) => ({
                id: c.id,
                nome: c.nome.trim(),
                pesoPadrao: Number(c.pesoPadrao) || 0,
                descricao: c.descricao.trim(),
                rubrica: c.rubrica
            }));

            onSubmit({
                nome: nome.trim(),
                codigoDisciplina: codigoDisciplina.trim().toUpperCase(),
                criterios: criteriosFormatados
            });
        }
    };

    return (
        <Stack component="form" onSubmit={handleSubmit} spacing={2.5}>
            {/* Campo NOME */}
            <Stack spacing={0.5}>
                <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'var(--tutoria-texto-secundario, #616161)', textTransform: 'uppercase' }}>
                    NOME
                </Typography>
                <TextField
                    placeholder="Ex: Modelo Padrão Algoritmos I"
                    value={nome}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        setNome(e.target.value);
                        if (errors.nome) setErrors((prev) => ({ ...prev, nome: '' }));
                    }}
                    fullWidth
                    disabled={isSubmitting}
                    error={Boolean(errors.nome)}
                    helperText={errors.nome}
                    slotProps={{
                        ...placeholderStyle,
                        input: {
                            sx: { height: '52px', borderRadius: '12px' }
                        }
                    }}
                />
            </Stack>

            {/* Campo CÓDIGO DA DISCIPLINA */}
            <Stack spacing={0.5}>
                <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'var(--tutoria-texto-secundario, #616161)', textTransform: 'uppercase' }}>
                    CÓDIGO DA DISCIPLINA
                </Typography>
                <TextField
                    placeholder="Ex: EXA854"
                    value={codigoDisciplina}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        setCodigoDisciplina(e.target.value);
                        if (errors.codigoDisciplina) setErrors((prev) => ({ ...prev, codigoDisciplina: '' }));
                    }}
                    fullWidth
                    disabled={isSubmitting}
                    error={Boolean(errors.codigoDisciplina)}
                    helperText={errors.codigoDisciplina}
                    slotProps={{
                        ...placeholderStyle,
                        input: {
                            sx: { height: '52px', borderRadius: '12px' }
                        }
                    }}
                />
            </Stack>

            {/* Seção de Critérios: Título em cima; porcentagem e botão adicionar embaixo */}
            <Stack spacing={1} sx={{ pt: 1 }}>
                <Typography
                    variant="caption"
                    sx={{
                        fontWeight: 'bold',
                        color: 'var(--tutoria-texto-secundario, #616161)',
                        letterSpacing: 1,
                        fontSize: '0.85rem'
                    }}
                >
                    CRITÉRIOS
                </Typography>

                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%'
                    }}
                >
                    <Chip
                        label={`Total: ${somaPesos}% / 100%`}
                        size="small"
                        color={somaPesos === 100 ? 'success' : 'default'}
                        variant={somaPesos === 100 ? 'filled' : 'outlined'}
                        sx={{
                            fontWeight: 'bold',
                            height: '28px',
                            fontSize: '0.8rem',
                            borderRadius: '14px'
                        }}
                    />

                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={<AddIcon />}
                        onClick={handleAdicionarCriterio}
                        disabled={isSubmitting}
                        sx={{
                            borderRadius: '20px',
                            textTransform: 'none',
                            fontWeight: 'bold',
                            px: 2,
                            py: 0.5,
                            fontSize: '0.82rem',
                            boxShadow: 'none',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        Adicionar Critério
                    </Button>
                </Box>
            </Stack>

            {errors.criterios && (
                <Typography variant="caption" color="error" sx={{ fontWeight: 'bold' }}>
                    {errors.criterios}
                </Typography>
            )}

            {/* Lista dos critérios */}
            <Stack spacing={2}>
                {criterios.map((criterio, idx) => (
                    <CriterioCard
                        key={criterio.id || idx}
                        criterio={criterio}
                        index={idx}
                        totalCriterios={criterios.length}
                        disabled={isSubmitting}
                        onAtualizar={(campo, valor) => handleAtualizarCriterio(idx, campo, valor)}
                        onSolicitarExclusao={() => setIndiceExclusao(idx)}
                        onAbrirRubrica={() => setIndiceRubrica(idx)}
                    />
                ))}
            </Stack>

            {/* Botão de envio padrão */}
            <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                fullWidth
                disabled={isSubmitting}
                sx={{
                    mt: 1,
                    height: '52px',
                    borderRadius: '12px',
                    fontWeight: 'bold',
                    textTransform: 'none',
                    fontSize: '1rem'
                }}
            >
                {isSubmitting ? 'Salvando...' : submitButtonLabel}
            </Button>

            {/* Confirmação de exclusão */}
            <Dialog
                open={indiceExclusao !== null}
                onClose={() => setIndiceExclusao(null)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle sx={{ fontWeight: 'bold' }}>
                    Confirmar exclusão
                </DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Tem certeza que deseja excluir o <strong>Critério {indiceExclusao !== null ? String(indiceExclusao + 1).padStart(2, '0') : ''}</strong>? Esta ação não poderá ser desfeita.
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setIndiceExclusao(null)} color="inherit">
                        Cancelar
                    </Button>
                    <Button onClick={handleConfirmarExclusao} color="error" variant="contained">
                        Excluir
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Modal de Rubricas */}
            {indiceRubrica !== null && (
                <RubricaDialog
                    open={indiceRubrica !== null}
                    criterioNumero={indiceRubrica + 1}
                    criterioNome={criterios[indiceRubrica]?.nome}
                    rubricaAtual={criterios[indiceRubrica]?.rubrica}
                    onSalvar={handleSalvarRubrica}
                    onClose={() => setIndiceRubrica(null)}
                />
            )}
        </Stack>
    );
}
