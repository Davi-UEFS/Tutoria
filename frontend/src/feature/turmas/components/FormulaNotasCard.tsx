import React from 'react';
import { Box, Button, Divider, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ArrowDropUpIcon from '@mui/icons-material/ArrowDropUp';
import { textFieldSx } from './textFieldSx';
import type { Rubrica } from '../../../shared/services/modeloService';

export interface CriterioOption {
    id: string;
    nome: string;
    pesoPadrao: number;
    descricao: string;
    rubrica?: Rubrica;
}

export interface ModeloOption {
    id: string;
    nome: string;
    codigoDisciplina: string;
    criterios: CriterioOption[];
}

export type PesoKey = 'assiduidade' | 'discussao' | 'contribuicao' | 'progresso';
export type Pesos = Record<string, number>; // Aceita chaves dinâmicas baseadas nos critérios

interface FormulaNotasCardProps {
    modeloBase: string;
    pesos: Pesos;
    modelosDisponiveis: ModeloOption[];
    onModeloBaseChange: (modeloId: string, modeloSelecionado?: ModeloOption) => void;
    onPesoChange: (chave: string, valor: number) => void;
    criteriosExibidos?: CriterioOption[];
    onEditarRubrica?: (criterio: CriterioOption, indice: number) => void;
}

export const FormulaNotasCard: React.FC<FormulaNotasCardProps> = ({
                                                                      modeloBase,
                                                                      pesos,
                                                                      modelosDisponiveis,
                                                                      onModeloBaseChange,
                                                                      onPesoChange,
                                                                      criteriosExibidos,
                                                                      onEditarRubrica,
                                                                  }) => {
    // Encontra o modelo atualmente selecionado.
    const modeloAtual = modelosDisponiveis.find((m) => m.id === modeloBase);

    // Os critérios vêm do pai (criteriosExibidos, ex.: turma já configurada ou com rubricas editadas)
    // ou do modelo selecionado. Sem nenhum dos dois, nada é exibido.
    const criterios = criteriosExibidos ?? modeloAtual?.criterios ?? [];

    // Calcula a soma dos pesos dos critérios.
    const somaPesos = Object.values(pesos).reduce((soma, peso) => soma + Number(peso || 0), 0);

    // Atualiza o modelo selecionado.
    const handleSelectChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const idSelecionado = e.target.value;
        const encontrado = modelosDisponiveis.find((m) => m.id === idSelecionado);
        onModeloBaseChange(idSelecionado, encontrado);
    };

    // Cria o campo para editar o peso de cada critério.
    const renderCampoPeso = (chave: string, rotulo: string, valor: number) => {
        const atualizarPeso = (novoPeso: number) => {
            onPesoChange(chave, Math.min(100, Math.max(0, novoPeso)));
        };

        return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <TextField
                    size="small"
                    type="number"
                    value={valor}
                    onChange={(e) => {
                        const valorDigitado = e.target.value;
                        if (valorDigitado === '') {
                            onPesoChange(chave, 0);
                            return;
                        }
                        const novoPeso = Number(valorDigitado);
                        if (Number.isFinite(novoPeso) && novoPeso >= 0 && novoPeso <= 100) {
                            onPesoChange(chave, novoPeso);
                        }
                    }}
                    slotProps={{
                        htmlInput: {
                            min: 0,
                            max: 100,
                            step: 'any',
                            'aria-label': `Peso ${rotulo}`,
                        },
                    }}
                    sx={[textFieldSx, { width: '70px', bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                />
                <Stack sx={{ height: 40, justifyContent: 'center' }}>
                    <IconButton
                        size="small"
                        aria-label={`Aumentar peso ${rotulo}`}
                        disabled={valor >= 100}
                        onClick={() => atualizarPeso(valor + 1)}
                        sx={{ p: 0, height: 20 }}
                    >
                        <ArrowDropUpIcon />
                    </IconButton>
                    <IconButton
                        size="small"
                        aria-label={`Diminuir peso ${rotulo}`}
                        disabled={valor <= 0}
                        onClick={() => atualizarPeso(valor - 1)}
                        sx={{ p: 0, height: 20 }}
                    >
                        <ArrowDropDownIcon />
                    </IconButton>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                    %
                </Typography>
            </Box>
        );
    };

    return (
        <>
            {/* Seletor do modelo base: sempre visível. */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #666)' }}>
                    MODELO BASE
                </Typography>
                <TextField
                    select
                    fullWidth
                    size="small"
                    value={modeloBase}
                    onChange={handleSelectChange}
                    sx={[textFieldSx, { mt: 0.5, bgcolor: 'var(--tutoria-superficie-sutil, #F7FAFC)' }]}
                >
                    <MenuItem value="">
                        <em>Selecione um modelo</em>
                    </MenuItem>
                    {modelosDisponiveis.map((modelo) => (
                        <MenuItem key={modelo.id} value={modelo.id}>
                            {modelo.nome} ({modelo.codigoDisciplina})
                        </MenuItem>
                    ))}
                </TextField>
            </Box>

            {/* Critérios e soma dos pesos só aparecem quando há critérios a exibir (modelo selecionado ou turma já configurada). */}
            {criterios.length > 0 && (
                <>
                    {criterios.map((criterio, indice) => (
                        <Box
                            key={criterio.id}
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                py: 1.5,
                                borderBottom: '1px solid var(--tutoria-borda, #F0F0F0)',
                            }}
                        >
                            <Box sx={{ maxWidth: '70%' }}>
                                <Typography variant="body1" sx={{ fontWeight: 600, color: 'var(--tutoria-texto, #1B2A4A)' }}>
                                    {criterio.nome}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {criterio.descricao}
                                </Typography>
                            </Box>
                            <Stack alignItems="flex-end" spacing={0.5}>
                                {renderCampoPeso(criterio.id, criterio.nome, pesos[criterio.id] ?? criterio.pesoPadrao)}
                                {onEditarRubrica && criterio.rubrica && (
                                    <Button size="small" type="button" onClick={() => onEditarRubrica(criterio, indice)}>
                                        Editar rubricas
                                    </Button>
                                )}
                            </Stack>
                        </Box>
                    ))}

                    <Divider sx={{ my: 2 }} />

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--tutoria-texto-secundario, #666)' }}>
                            Soma dos pesos
                        </Typography>
                        <Box
                            sx={{
                                bgcolor: somaPesos === 0 || somaPesos === 100 ? 'var(--tutoria-fundo-sucesso, #DCFCE7)' : 'var(--tutoria-fundo-erro, #FEE2E2)',
                                color: somaPesos === 0 || somaPesos === 100 ? 'var(--tutoria-texto-sucesso, #15803D)' : 'var(--tutoria-texto-erro, #B91C1C)',
                                fontWeight: 800,
                                px: 1.5,
                                py: 0.5,
                                borderRadius: 2,
                                fontSize: '14px',
                            }}
                        >
                            {somaPesos}%
                        </Box>
                    </Box>
                </>
            )}
        </>
    );
};
