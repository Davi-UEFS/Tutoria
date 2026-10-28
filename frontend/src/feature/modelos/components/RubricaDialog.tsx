import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Stack,
    Typography,
    Box
} from '@mui/material';
import type { Rubrica } from '../../../shared/services/modeloService';

interface RubricaDialogProps {
    open: boolean;
    criterioNumero: number;
    criterioNome: string;
    rubricaAtual?: Rubrica;
    onSalvar: (rubrica: Rubrica) => void;
    onClose: () => void;
}

export default function RubricaDialog({
    open,
    criterioNumero,
    criterioNome,
    rubricaAtual,
    onSalvar,
    onClose
}: RubricaDialogProps) {
    const [rubrica, setRubrica] = useState<Rubrica>({
        p0: '',
        p25: '',
        p50: '',
        p75: '',
        p100: ''
    });

    useEffect(() => {
        if (rubricaAtual) {
            setRubrica(rubricaAtual);
        } else {
            setRubrica({ p0: '', p25: '', p50: '', p75: '', p100: '' });
        }
    }, [rubricaAtual, open]);

    const handleChange = (campo: keyof Rubrica, valor: string) => {
        setRubrica((prev) => ({ ...prev, [campo]: valor }));
    };

    const handleConfirmar = () => {
        onSalvar(rubrica);
        onClose();
    };

    const campos: { chave: keyof Rubrica; label: string }[] = [
        { chave: 'p0', label: '0%:' },
        { chave: 'p25', label: '25%:' },
        { chave: 'p50', label: '50%:' },
        { chave: 'p75', label: '75%:' },
        { chave: 'p100', label: '100%:' }
    ];

    return (
        <Dialog
            open={open}
            onClose={onClose}
            fullWidth
            maxWidth="xs"
            slotProps={{ paper: { sx: { borderRadius: 3, p: 1 } } }}
        >
            <DialogTitle sx={{ textAlign: 'center', pb: 1 }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold' }}>
                    Rubrica
                </Typography>
                <Typography variant="body2" color="text.secondary">
                    {String(criterioNumero).padStart(2, '0')} - {criterioNome || 'Critério'}
                </Typography>
            </DialogTitle>

            <DialogContent sx={{ pt: 1 }}>
                <Stack spacing={2} sx={{ mt: 1 }}>
                    {campos.map(({ chave, label }) => (
                        <Box key={chave}>
                            <Typography
                                variant="caption"
                                sx={{
                                    fontWeight: 'bold',
                                    color: 'grey.700',
                                    display: 'block',
                                    mb: 0.5
                                }}
                            >
                                {label}
                            </Typography>
                            <TextField
                                fullWidth
                                variant="outlined"
                                value={rubrica[chave]}
                                onChange={(e) => handleChange(chave, e.target.value)}
                                placeholder="Descrição do nível esperado..."
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        borderRadius: '12px'
                                    }
                                }}
                            />
                        </Box>
                    ))}
                </Stack>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between' }}>
                <Button onClick={onClose} color="inherit" sx={{ fontWeight: 'bold' }}>
                    Cancelar
                </Button>
                <Button
                    onClick={handleConfirmar}
                    variant="contained"
                    color="primary"
                    sx={{ borderRadius: 2, px: 3 }}
                >
                    Salvar
                </Button>
            </DialogActions>
        </Dialog>
    );
}
