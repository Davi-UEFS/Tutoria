import {
    Stack,
    TextField,
    Button,
    Typography,
    Chip,
    InputAdornment,
    Box,
    Card,
    CardContent
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import StatusBadge from '../../../shared/components/StatusBadge';
import type { Rubrica } from '../../../shared/services/modeloService';

export interface CriterioFormState {
    id: string;
    nome: string;
    pesoPadrao: number | '';
    descricao: string;
    rubrica?: Rubrica;
}

interface CriterioCardProps {
    criterio: CriterioFormState;
    index: number;
    totalCriterios: number;
    disabled?: boolean;
    onAtualizar: (campo: keyof CriterioFormState, valor: any) => void;
    onSolicitarExclusao: () => void;
    onAbrirRubrica: () => void;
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

export default function CriterioCard({
    criterio,
    index,
    totalCriterios,
    disabled = false,
    onAtualizar,
    onSolicitarExclusao,
    onAbrirRubrica
}: CriterioCardProps) {
    const rubricaDefinida = Boolean(
        criterio.rubrica && (criterio.rubrica.p0 || criterio.rubrica.p100)
    );

    return (
        <Card
            variant="outlined"
            sx={{
                borderRadius: '12px',
                borderColor: 'var(--tutoria-borda, #E5E7EB)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
            }}
        >
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Stack spacing={2}>
                    {/* Linha superior: identificador à esquerda e botão excluir à direita */}
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            width: '100%'
                        }}
                    >
                        <Chip
                            label={String(index + 1).padStart(2, '0')}
                            size="small"
                            color="primary"
                            sx={{ fontWeight: 'bold', borderRadius: 1.5 }}
                        />

                        {totalCriterios > 1 && (
                            <Button
                                size="small"
                                color="error"
                                startIcon={<DeleteIcon fontSize="small" />}
                                onClick={onSolicitarExclusao}
                                disabled={disabled}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 'bold',
                                    p: 0,
                                    minWidth: 'auto'
                                }}
                            >
                                Excluir
                            </Button>
                        )}
                    </Box>

                    {/* Inputs de Nome e Peso alinhados horizontalmente */}
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
                        <Stack spacing={0.5} sx={{ flex: 1 }}>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 'bold',
                                    color: 'var(--tutoria-texto-secundario, #616161)',
                                    lineHeight: 1.5,
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                NOME
                            </Typography>
                            <TextField
                                placeholder="Ex: Assiduidade"
                                value={criterio.nome}
                                onChange={(e) => onAtualizar('nome', e.target.value)}
                                fullWidth
                                disabled={disabled}
                                slotProps={{
                                    ...placeholderStyle,
                                    input: {
                                        sx: { height: '52px', borderRadius: '12px' }
                                    }
                                }}
                            />
                        </Stack>

                        <Stack spacing={0.5} sx={{ width: 120 }}>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 'bold',
                                    color: 'var(--tutoria-texto-secundario, #616161)',
                                    lineHeight: 1.5,
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                PESO PADRÃO
                            </Typography>
                            <TextField
                                type="text"
                                placeholder="0"
                                value={criterio.pesoPadrao}
                                onChange={(e) => {
                                    const valor = e.target.value;
                                    if (valor === '' || /^[0-9\b]+$/.test(valor)) {
                                        onAtualizar('pesoPadrao', valor === '' ? '' : Number(valor));
                                    }
                                }}
                                fullWidth
                                disabled={disabled}
                                slotProps={{
                                    htmlInput: {
                                        sx: placeholderStyle.htmlInput.sx,
                                        'data-testid': `peso-input-${index}`,
                                    },
                                    input: {
                                        sx: { height: '52px', borderRadius: '12px' },
                                        endAdornment: <InputAdornment position="end">%</InputAdornment>
                                    }
                                }}
                            />
                        </Stack>
                    </Stack>

                    {/* Descrição */}
                    <Stack spacing={0.5}>
                        <Typography variant="caption" sx={{ fontWeight: 'bold', color: 'var(--tutoria-texto-secundario, #616161)' }}>
                            DESCRIÇÃO
                        </Typography>
                        <TextField
                            multiline
                            rows={2}
                            placeholder="Detalhe o objetivo avaliativo deste segmento..."
                            value={criterio.descricao}
                            onChange={(e) => onAtualizar('descricao', e.target.value)}
                            fullWidth
                            disabled={disabled}
                            slotProps={{
                                ...placeholderStyle,
                                input: {
                                    sx: { borderRadius: '12px' }
                                }
                            }}
                        />
                    </Stack>

                    {/* Botão de Rubrica e Status com dimensões equivalentes */}
                    <Stack
                        direction="row"
                        spacing={1}
                        useFlexGap
                        sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                    >
                        <Button
                            variant="contained"
                            color="primary"
                            onClick={onAbrirRubrica}
                            disabled={disabled}
                            sx={{
                                borderRadius: '8px',
                                textTransform: 'none',
                                fontWeight: 600,
                                px: 2,
                                minHeight: 32,
                                boxShadow: 'none',
                                fontSize: '0.8rem',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            {rubricaDefinida ? 'Editar rubricas' : 'Adicionar rubricas'}
                        </Button>

                        <StatusBadge status={rubricaDefinida ? 'definida' : 'nao-definida'} />
                    </Stack>
                </Stack>
            </CardContent>
        </Card>
    );
}
