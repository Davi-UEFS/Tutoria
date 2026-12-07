import { useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Stack,
    Tab,
    Tabs,
    Typography,
} from '@mui/material';

import FeedbackIndividualDialog, {
    type FeedbackSelecionado,
} from './FeedbackIndividualDialog';
import type { DadosDesempenho } from '../../../shared/services/desempenhoService';

interface Props {
    dados: DadosDesempenho;
    onClose: () => void;
}

function formatarData(valor: string): string {
    const data = valor.slice(0, 10);
    const partes = data.split('-');

    return partes.length === 3
        ? `${partes[2]}/${partes[1]}/${partes[0]}`
        : valor;
}

function formatarNota(valor: number): string {
    return valor.toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2,
    });
}

export default function ResultadosAlunoDialog({
    dados,
    onClose,
}: Props) {
    const [aba, setAba] = useState(0);
    const [feedbackSelecionado, setFeedbackSelecionado] =
        useState<FeedbackSelecionado | null>(null);

    return (
        <>
            <Dialog
                open
                onClose={onClose}
                fullWidth
                maxWidth="sm"
                aria-labelledby="resultados-aluno-titulo"
            >
                <DialogTitle id="resultados-aluno-titulo">
                    {dados.turma.nome}
                    <Typography
                        component="span"
                        display="block"
                        variant="body2"
                        color="text.secondary"
                    >
                        Meus resultados
                    </Typography>
                </DialogTitle>

                <Tabs
                    value={aba}
                    onChange={(_, valor: number) => setAba(valor)}
                    variant="scrollable"
                    scrollButtons="auto"
                    aria-label="Resultados do aluno"
                    sx={{ px: { xs: 1, sm: 2 }, borderBottom: 1, borderColor: 'divider' }}
                >
                    {['Notas por problema', 'Frequência', 'Feedbacks', 'Notas por sessão'].map(
                        (rotulo, indice) => (
                            <Tab
                                key={rotulo}
                                label={rotulo}
                                id={`resultado-aba-${indice}`}
                                aria-controls={`resultado-painel-${indice}`}
                            />
                        ),
                    )}
                </Tabs>

                <DialogContent>
                    <Box
                        role="tabpanel"
                        id={`resultado-painel-${aba}`}
                        aria-labelledby={`resultado-aba-${aba}`}
                    >
                        {aba === 0 && (
                            <Stack spacing={2}>
                                <Typography variant="body2" color="text.secondary">
                                    Notas por problema calculadas pelo sistema.
                                    Avaliações pendentes não são exibidas como zero.
                                </Typography>

                                {dados.problemas.length === 0 && (
                                    <Alert severity="info">
                                        Nenhum problema cadastrado nesta turma.
                                    </Alert>
                                )}

                                {dados.problemas.map(({ problema, nota, erro }) => (
                                    <Box
                                        key={problema.id}
                                        sx={{
                                            border: '1px solid var(--tutoria-borda, #e2e8f0)',
                                            borderRadius: 2,
                                            p: 2,
                                        }}
                                    >
                                        <Typography
                                            fontWeight={700}
                                            sx={{ color: 'var(--tutoria-texto, #14243b)' }}
                                        >
                                            {problema.titulo}
                                        </Typography>

                                        <Typography
                                            variant="body2"
                                            color={erro ? 'error' : 'text.secondary'}
                                            sx={{ mt: 1 }}
                                        >
                                            {erro
                                                ? 'Não foi possível consultar esta nota.'
                                                : nota === null
                                                    ? 'Nota ainda não disponível.'
                                                    : `Nota: ${formatarNota(nota)} / 10`}
                                        </Typography>
                                    </Box>
                                ))}
                            </Stack>
                        )}

                        {aba === 1 && (
                            <Stack spacing={2}>
                                {dados.erroFrequencia || !dados.frequencia ? (
                                    <Alert severity="error">
                                        Não foi possível consultar a frequência.
                                        Feche esta janela e use “Atualizar” para tentar novamente.
                                    </Alert>
                                ) : dados.frequencia.resumo.totalSessoes === 0 ? (
                                    <Alert severity="info">
                                        Nenhuma frequência registrada nesta turma.
                                    </Alert>
                                ) : (
                                    <>
                                        <Typography fontWeight={700}>
                                            Frequência:{' '}
                                            {dados.frequencia.resumo.percentualFrequencia
                                                .toLocaleString('pt-BR', {
                                                    maximumFractionDigits: 1,
                                                })}%
                                        </Typography>

                                        <Typography variant="body2" color="text.secondary">
                                            Sessões: {dados.frequencia.resumo.totalSessoes}
                                            {' · '}
                                            Presenças: {dados.frequencia.resumo.presencas}
                                            {' · '}
                                            Faltas: {dados.frequencia.resumo.faltas}
                                            {' '}
                                            ({dados.frequencia.resumo.faltasJustificadas}
                                            {' '}justificadas)
                                        </Typography>

                                        {dados.frequencia.historico.map(item => (
                                            <Box
                                                key={item.sessaoId}
                                                sx={{
                                                    border: '1px solid var(--tutoria-borda, #e2e8f0)',
                                                    borderRadius: 2,
                                                    p: 2,
                                                }}
                                            >
                                                <Typography
                                                    fontWeight={700}
                                                    sx={{ color: 'var(--tutoria-texto, #14243b)' }}
                                                >
                                                    {item.problemaNome}
                                                </Typography>

                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                    sx={{ mb: 1 }}
                                                >
                                                    {formatarData(item.sessaoData)}
                                                </Typography>

                                                <Chip
                                                    size="small"
                                                    label={
                                                        item.presente
                                                            ? 'Presente'
                                                            : item.faltaJustificada
                                                                ? 'Falta justificada'
                                                                : 'Ausente'
                                                    }
                                                    color={
                                                        item.presente
                                                            ? 'success'
                                                            : item.faltaJustificada
                                                                ? 'warning'
                                                                : 'info'
                                                    }
                                                />
                                            </Box>
                                        ))}
                                    </>
                                )}
                            </Stack>
                        )}

                        {aba === 2 && (
                            <Stack spacing={2}>
                                {dados.sessoes.length === 0 && (
                                    <Alert severity="info">
                                        Nenhuma sessão concluída disponível.
                                    </Alert>
                                )}

                                {dados.sessoes.map(resultado => {
                                    const texto =
                                        resultado.feedback?.feedbackIndividual;

                                    return (
                                        <Box
                                            key={resultado.sessao.id}
                                            sx={{
                                                border: '1px solid var(--tutoria-borda, #e2e8f0)',
                                                borderRadius: 2,
                                                p: 2,
                                            }}
                                        >
                                            <Typography
                                                fontWeight={700}
                                                sx={{ color: 'var(--tutoria-texto, #14243b)' }}
                                            >
                                                {resultado.problema}
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                            >
                                                {formatarData(resultado.sessao.dataPlanejada)}
                                            </Typography>

                                            <Divider sx={{ my: 1.5 }} />

                                            {resultado.erro ? (
                                                <Typography variant="body2" color="error">
                                                    Não foi possível consultar o feedback.
                                                </Typography>
                                            ) : resultado.semParticipacao ? (
                                                <Typography variant="body2" color="text.secondary">
                                                    Você entrou na turma depois desta sessão, então não há presença nem feedback registrados para você.
                                                </Typography>
                                            ) : texto?.trim() ? (
                                                <Button
                                                    variant="outlined"
                                                    onClick={() => setFeedbackSelecionado({
                                                        sessao: resultado.sessao,
                                                        numero: formatarData(
                                                            resultado.sessao.dataPlanejada,
                                                        ),
                                                        problema: resultado.problema,
                                                        tutorNome: dados.turma.professorNome,
                                                        tutorFotoPerfilUrl: resultado.feedback?.tutorFotoPerfilUrl ?? null,
                                                        texto,
                                                    })}
                                                >
                                                    Ler feedback do tutor
                                                </Button>
                                            ) : (
                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                >
                                                    Nenhum feedback disponível nesta sessão.
                                                </Typography>
                                            )}
                                        </Box>
                                    );
                                })}
                            </Stack>
                        )}

                        {aba === 3 && (
                            <Stack spacing={2}>
                                <Typography variant="body2" color="text.secondary">
                                    Notas registradas em sessões concluídas com chamada realizada.
                                    Valores ausentes são exibidos como traço, não como zero.
                                </Typography>

                                {dados.sessoes.length === 0 && (
                                    <Alert severity="info">
                                        Nenhuma sessão concluída disponível.
                                    </Alert>
                                )}

                                {dados.sessoes.map(resultado => (
                                    <Box
                                        key={resultado.sessao.id}
                                        sx={{ border: '1px solid var(--tutoria-borda, #e2e8f0)', borderRadius: 2, p: 2 }}
                                    >
                                        <Typography fontWeight={700} sx={{ color: 'var(--tutoria-texto, #14243b)' }}>
                                            {resultado.problema}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                                            {formatarData(resultado.sessao.dataPlanejada)}
                                        </Typography>

                                        {resultado.erroNota || !resultado.nota ? (
                                            <Alert severity="info">
                                                {resultado.erroNota
                                                    ? 'Não foi possível consultar a nota desta sessão.'
                                                    : 'Ainda não há nota disponível para esta sessão.'}
                                            </Alert>
                                        ) : (
                                            <Stack spacing={1}>
                                                {[
                                                    ['Nota final', resultado.nota.notaFinal],
                                                    ['Nota do tutor', resultado.nota.notaTutor],
                                                    ['Autoavaliação', resultado.nota.notaAuto],
                                                    ['Avaliação dos pares', resultado.nota.notaPares],
                                                ].map(([rotulo, valor]) => (
                                                    <Stack key={String(rotulo)} direction="row" justifyContent="space-between" spacing={2}>
                                                        <Typography variant="body2" color="text.secondary">{rotulo}</Typography>
                                                        <Typography variant="body2" fontWeight={700}>
                                                            {typeof valor === 'number'
                                                                ? valor.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
                                                                : '—'}
                                                        </Typography>
                                                    </Stack>
                                                ))}
                                            </Stack>
                                        )}
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Box>
                </DialogContent>

                <DialogActions>
                    <Button onClick={onClose}>Fechar</Button>
                </DialogActions>
            </Dialog>

            <FeedbackIndividualDialog
                feedback={feedbackSelecionado}
                onClose={() => setFeedbackSelecionado(null)}
            />
        </>
    );
}
