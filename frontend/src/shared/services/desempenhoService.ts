import { isAxiosError } from 'axios';
import { api } from './api';
import {
    inscricaoService,
    type InscricaoResponse,
} from './inscricaoService';
import {
    buscarMeuFeedback,
    type MeuFeedbackResponse,
} from './feedbackIndividualService';
import {
    turmaService,
    type TurmaResponseDTO,
} from './turmaService';
import {
    buscarProblemasPorTurma,
    type Problema,
} from './problemasService';
import {
    listarSessoesPorTurma,
    type Sessao,
} from './sessaoService';
import {
    frequenciaService,
    type FrequenciaResponse,
} from './frequenciaService';

interface NotasProblemaResponse {
    problemaId: string;
    alunoId: string;
    notaFinalProblema: number | null;
    comentarioFeedback: string | null;
    dataRegistro: string | null;
    sessoes: {
        sessaoId: string;
        status: string;
        notaSessaoFinal: number | null;
    }[];
}

export interface NotaSessaoAluno {
    sessaoId: string;
    problemaId: string;
    sessaoData: string;
    notaFinal: number | null;
    notaTutor: number | null;
    notaAuto: number | null;
    notaPares: number | null;
    pesoNotaTutor: number | null;
    pesoNotaAutoavaliacao: number | null;
    pesoNotaAvaliacaoPares: number | null;
}

export interface ResultadoProblema {
    problema: Problema;
    nota: number | null;
    erro: boolean;
}

export interface ResultadoSessao {
    sessao: Sessao;
    problema: string;
    feedback: MeuFeedbackResponse | null;
    erro: boolean;
    semParticipacao: boolean;
    nota: NotaSessaoAluno | null;
    erroNota: boolean;
}

export interface DadosDesempenho {
    turma: TurmaResponseDTO;
    problemas: ResultadoProblema[];
    sessoes: ResultadoSessao[];
    frequencia: FrequenciaResponse | null;
    erroFrequencia: boolean;
}

export interface TurmaDesempenho {
    id: string;
    nome: string;
    dados: DadosDesempenho | null;
    erro: string | null;
}

// Limita a quantidade de consultas simultâneas.
async function mapearEmLotes<T, R>(
    itens: T[],
    carregar: (item: T) => Promise<R>,
): Promise<R[]> {
    const resultados: R[] = [];

    for (let inicio = 0; inicio < itens.length; inicio += 4) {
        const lote = itens.slice(inicio, inicio + 4);
        resultados.push(...await Promise.all(lote.map(carregar)));
    }

    return resultados;
}

async function listarTodasAsSessoes(
    turmaId: string,
): Promise<Sessao[]> {
    const sessoes: Sessao[] = [];
    let pagina = 0;
    let totalPaginas = 1;

    while (pagina < totalPaginas) {
        const resposta = await listarSessoesPorTurma(
            turmaId,
            pagina,
            100,
        );

        sessoes.push(...resposta.content);
        totalPaginas = resposta.totalPages;
        pagina += 1;
    }

    return sessoes;
}

async function buscarNota(
    problema: Problema,
    alunoId: string,
): Promise<ResultadoProblema> {
    try {
        const response = await api.get<NotasProblemaResponse>(
            `/api/problemas/${encodeURIComponent(problema.id)}` +
            `/alunos/${encodeURIComponent(alunoId)}/notas`,
        );

        if (
            response.data.alunoId !== alunoId ||
            response.data.problemaId !== problema.id
        ) {
            throw new Error('A API retornou notas de outro registro.');
        }

        const nota = response.data.notaFinalProblema;

        if (
            nota !== null &&
            (typeof nota !== 'number' || !Number.isFinite(nota))
        ) {
            throw new Error('A API retornou uma nota inválida.');
        }

        return {
            problema,
            nota,
            erro: false,
        };
    } catch {
        return {
            problema,
            nota: null,
            erro: true,
        };
    }
}

async function buscarNotaDaSessao(sessaoId: string): Promise<NotaSessaoAluno> {
    const response = await api.get<NotaSessaoAluno>(
        `/api/alunos/me/sessoes/${encodeURIComponent(sessaoId)}/notas`,
    );
    if (response.data.sessaoId !== sessaoId) {
        throw new Error('A API retornou notas de outra sessão.');
    }
    return response.data;
}

async function carregarTurma(
    inscricao: InscricaoResponse,
): Promise<TurmaDesempenho> {
    const base = {
        id: inscricao.turma_id,
        nome: inscricao.nomeTurma,
    };

    try {
        const [turma, problemas, sessoes, frequencia] =
            await Promise.all([
                turmaService.buscarPorId(inscricao.turma_id),
                buscarProblemasPorTurma(inscricao.turma_id),
                listarTodasAsSessoes(inscricao.turma_id),
                frequenciaService
                    .buscarPorTurma(inscricao.turma_id)
                    .catch(() => null),
            ]);

        const notas = await mapearEmLotes(
            problemas,
            problema => buscarNota(problema, inscricao.aluno_id),
        );

        const nomesProblemas = new Map(
            problemas.map(problema => [
                problema.id,
                problema.titulo,
            ]),
        );

        const concluidas = sessoes
            .filter(sessao => sessao.status === 'CONCLUIDA')
            .sort((a, b) =>
                b.dataPlanejada.localeCompare(a.dataPlanejada),
            );

        const resultadosSessoes = await mapearEmLotes(
            concluidas,
            async (sessao): Promise<ResultadoSessao> => {
                const resultadoBase = {
                    sessao,
                    problema:
                        nomesProblemas.get(sessao.problemaId) ??
                        'Problema não identificado',
                };

                const [resultadoFeedback, resultadoNota] = await Promise.allSettled([
                    buscarMeuFeedback(sessao.id),
                    buscarNotaDaSessao(sessao.id),
                ]);

                const feedback = resultadoFeedback.status === 'fulfilled'
                    ? resultadoFeedback.value
                    : null;
                const nota = resultadoNota.status === 'fulfilled'
                    ? resultadoNota.value
                    : null;
                const semParticipacao = resultadoFeedback.status === 'rejected'
                    && isAxiosError(resultadoFeedback.reason)
                    && resultadoFeedback.reason.response?.status === 404;

                if (feedback && typeof feedback.presente !== 'boolean') {
                    return {
                        ...resultadoBase,
                        feedback: null,
                        erro: true,
                        semParticipacao: false,
                        nota,
                        erroNota: resultadoNota.status === 'rejected',
                    };
                }

                // Erros de notas e feedback são independentes; não viram nota zero nem falta.
                return {
                    ...resultadoBase,
                    feedback,
                    erro: resultadoFeedback.status === 'rejected' && !semParticipacao,
                    semParticipacao,
                    nota,
                    erroNota: resultadoNota.status === 'rejected',
                };
            },
        );

        return {
            ...base,
            dados: {
                turma,
                problemas: notas,
                sessoes: resultadosSessoes,
                frequencia,
                erroFrequencia: frequencia === null,
            },
            erro: null,
        };
    } catch {
        return {
            ...base,
            dados: null,
            erro: 'Não foi possível carregar os resultados desta turma.',
        };
    }
}

export const desempenhoService = {
    async carregar(): Promise<TurmaDesempenho[]> {
        const inscricoes = await inscricaoService.listarMinhasTurmas();

        return mapearEmLotes(inscricoes, carregarTurma);
    },
};
