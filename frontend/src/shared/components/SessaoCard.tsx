import React from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { SessaoOptionsMenu } from './SessaoOptionsMenu';
import type { Sessao } from '../services/sessaoService';

interface ResultadoAluno {
    presente: boolean;
    faltaJustificada?: boolean;
    notaSessaoFinal?: number | null;
}

interface SessaoCardProps {
    sessao: Sessao;
    titulo: string;
    nomeProblema?: string;
    children?: React.ReactNode;
    resultadoAluno?: ResultadoAluno;
    complementoPresenca?: string;
    onEdit?: (sessao: Sessao) => void;
    onDelete?: (sessao: Sessao) => void;
    onDetails?: (sessaoId: string) => void;
    onEvaluate?: (sessaoId: string) => void;
    mostrarModelo?: boolean;
    acoesDesabilitadas?: boolean;
}

const FONTE = "'Poppins', sans-serif";

export const SessaoCard: React.FC<SessaoCardProps> = ({
    sessao,
    titulo,
    nomeProblema = 'Problema',
    children,
    resultadoAluno,
    complementoPresenca,
    onEdit,
    onDelete,
    onDetails,
    onEvaluate,
    mostrarModelo = false,
    acoesDesabilitadas = false,
}) => {
    const planejada = sessao.status === 'PLANEJADA';
    const emAndamento = sessao.status === 'EM_ANDAMENTO';
    const concluida =
        sessao.status === 'CONCLUIDA' ||
        sessao.status === 'Concluída';

    const temMenu = !emAndamento && (
        (planejada && Boolean(onEdit || onDelete)) ||
        (concluida && Boolean(onDelete))
    );

    const sessaoEmAndamento =
        (sessao.status === "EM_ANDAMENTO" || sessao.status === "Em andamento") &&
        (sessao.autoavaliacao || sessao.avaliacaoPares);

    const statusExibido = ({
        CONCLUIDA: 'Concluída',
        EM_ANDAMENTO: 'Em andamento',
        PLANEJADA: 'Planejada',
        ARQUIVADA: 'Arquivada',
    } as Record<string, string>)[sessao.status] ?? sessao.status;

    const justificada =
        resultadoAluno?.presente === false &&
        resultadoAluno.faltaJustificada === true;

    const nota = resultadoAluno?.notaSessaoFinal;
    const notaNumerica = typeof nota === 'number' && Number.isFinite(nota);
    const notaAprovada = notaNumerica && nota >= 7;

    let textoNota = 'Nota indisponível';

    if (justificada) {
        textoNota = 'Fora da média';
    } else if (typeof nota === 'number' && Number.isFinite(nota)) {
        textoNota = `Nota: ${nota.toLocaleString('pt-BR', {
            maximumFractionDigits: 2,
        })}`;
    } else if (resultadoAluno?.presente && nota === null) {
        textoNota = 'Avaliação pendente';
    }

    const textoPresenca = justificada
        ? 'Falta justificada'
        : resultadoAluno?.presente
            ? 'Presente'
            : 'Ausente';

    const corPresenca = justificada
        ? 'var(--tutoria-texto-aviso, #946200)'
        : resultadoAluno?.presente
            ? 'var(--tutoria-texto-sucesso, #008268)'
            : 'var(--tutoria-texto-secundario, #818181)';
    const corNota = justificada
        ? 'var(--tutoria-texto-aviso, #946200)'
        : notaNumerica
            ? notaAprovada
                ? 'var(--tutoria-texto-sucesso, #008268)'
                : 'var(--tutoria-texto-aviso, #946200)'
            : 'var(--tutoria-link, #056AB5)';
    const fundoNota = justificada
        ? 'var(--tutoria-fundo-aviso, #FFF8E8)'
        : notaNumerica
            ? notaAprovada
                ? 'var(--tutoria-fundo-sucesso, #E7F8EF)'
                : 'var(--tutoria-fundo-aviso, #FFF8E8)'
            : 'var(--tutoria-fundo-info, #EFF9FF)';
    const bordaNota = justificada
        ? 'var(--tutoria-borda-aviso, #F4DFAE)'
        : notaNumerica
            ? notaAprovada
                ? 'var(--tutoria-borda-sucesso, #BFEBD3)'
                : 'var(--tutoria-borda-aviso, #F4DFAE)'
            : 'var(--tutoria-borda-info, #D7EFFF)';

    const renderDateBox = (dateString: string) => {
        const date = new Date(dateString);

        const month = date
            .toLocaleString('pt-BR', { month: 'short', timeZone: 'UTC' })
            .toUpperCase();

        const day = date.getUTCDate().toString().padStart(2, '0');

        return (
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    backgroundColor: 'var(--tutoria-fundo-info, #DCE9FF)',
                    borderRadius: '12px',
                }}
            >
                <Typography
                    sx={{
                        fontFamily: FONTE,
                        fontWeight: 700,
                        fontSize: '10.4px',
                        lineHeight: '10px',
                        color: 'var(--tutoria-link, #006194)',
                        textTransform: 'uppercase',
                    }}
                >
                    {month}
                </Typography>

                <Typography
                    sx={{
                        fontFamily: FONTE,
                        fontWeight: 700,
                        fontSize: '18.4px',
                        lineHeight: '18px',
                        color: 'var(--tutoria-link, #006194)',
                        mt: 0.5,
                    }}
                >
                    {day}
                </Typography>
            </Box>
        );
    };

    return (
        <Box
            sx={{
                width: '100%',
                backgroundColor: 'var(--tutoria-superficie-sutil, #F2F2F2)',
                borderRadius: '12px',
                p: 2,
                boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
                position: 'relative',
                minHeight: 132,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            {temMenu && (
                <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                    <SessaoOptionsMenu
                        onEdit={planejada && onEdit
                            ? () => onEdit(sessao)
                            : undefined}
                        onDelete={onDelete
                            ? () => onDelete(sessao)
                            : undefined}
                        disabled={acoesDesabilitadas}
                    />
                </Box>
            )}

            <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
                {renderDateBox(sessao.dataPlanejada)}

                <Stack sx={{ flex: 1, minWidth: 0 }}>
                    <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        useFlexGap
                        flexWrap="wrap"
                        gap={1}
                        sx={{ mt: 'auto', pr: temMenu ? 4 : 0 }}
                    >

                        <Stack direction="column" spacing={0} sx={{ mb: 2 }}>
                            <Typography
                                sx={{
                                    fontFamily: FONTE,
                                    fontWeight: 600,
                                    fontSize: '16px',
                                    color: 'var(--tutoria-texto, #0B1C30)',
                                    minWidth: 0,
                                }}
                            >
                                {titulo}
                            </Typography>

                            <Typography
                                sx={{
                                    fontFamily: FONTE,
                                    fontWeight: 400,
                                    fontSize: '13px',
                                    color: 'var(--tutoria-texto-secundario, #3F4850)',
                                }}
                            >
                                {nomeProblema}
                            </Typography>
                            {mostrarModelo && <Typography sx={{ fontFamily: FONTE, fontSize: '12px', color: 'var(--tutoria-texto-secundario, #3F4850)' }}>
                                {sessao.modeloAvaliacao === 'DIRETA' ? 'Avaliação direta' : 'Avaliação por rubricas'}
                            </Typography>}
                        </Stack>

                        <Box
                            sx={{
                                display: 'inline-flex',
                                flexShrink: 0,
                                px: 1,
                                py: 0.2,
                                backgroundColor: concluida ? 'var(--tutoria-fundo-info, #DCE9FF)' : 'var(--tutoria-fundo-aviso, #FFDBCA)',
                                borderRadius: '9999px',
                            }}
                        >
                            <Typography
                                sx={{
                                    fontFamily: FONTE,
                                    fontWeight: 700,
                                    fontSize: '13px',
                                    color: concluida ? 'var(--tutoria-texto-sucesso, #006947)' : 'var(--tutoria-texto-aviso, #341100)',
                                    letterSpacing: '0.66px',
                                    textTransform: 'uppercase',
                                }}
                            >
                                {statusExibido}
                            </Typography>
                        </Box>
                    </Stack>

                </Stack>
            </Stack>

            {concluida && resultadoAluno && (
                <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    useFlexGap
                    flexWrap="wrap"
                    gap={1}
                >
                    <Typography
                        sx={{
                            fontFamily: FONTE,
                            fontWeight: 600,
                            fontSize: '13px',
                            color: corPresenca,
                        }}
                    >
                        {complementoPresenca ?? textoPresenca}
                    </Typography>

                    <Box
                        sx={{
                            px: 1.25,
                            py: 0.375,
                            borderRadius: '10px',
                            backgroundColor: fundoNota,
                            border: '1px solid',
                            borderColor: bordaNota,
                        }}
                    >
                        <Typography
                            sx={{
                                fontFamily: FONTE,
                                fontSize: '14px',
                                fontWeight: 600,
                                color: corNota,
                            }}
                        >
                            {textoNota}
                        </Typography>
                    </Box>
                </Stack>
            )}

            {sessaoEmAndamento && onEvaluate && (
                <Stack direction="row" sx={{ justifyContent: "flex-end", mt: 1 }}>
                    <Button
                        size="small"
                        variant="contained"
                        sx={{
                            color: "secondary.contrastText", backgroundColor: "secondary.main", textTransform: "none", fontFamily: "'Poppins', sans-serif", fontWeight: 600, fontSize: "14px",
                            "&:hover": {
                                backgroundColor: "secondary.dark",

                            },
                        }}
                        onClick={() => onEvaluate(sessao.id)}
                        disabled={acoesDesabilitadas}
                    >
                        Fazer avaliações
                    </Button>
                </Stack>
            )}

            {concluida && onDetails && (
                <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 'auto' }}>
                    <Button
                        size="small"
                        onClick={() => onDetails(sessao.id)}
                        sx={{
                            color: 'var(--tutoria-link, #006194)',
                            textTransform: 'none',
                            fontFamily: FONTE,
                            fontWeight: 600,
                            fontSize: '13px',
                        }}
                    >
                        Ver detalhes
                    </Button>
                </Stack>
            )}

            {children}
        </Box>
    );
};
