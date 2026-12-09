
import { api } from './api';
import { turmaService } from './turmaService';

export interface InscricaoResponse {
    aluno_id: string;
    turma_id: string;
    tutorNome: string;
    nomeTurma: string;
    nomeDisciplina: string;
    dataIngresso: string;
    ativa: boolean;
    turmaAtiva?: boolean;
    dataRemocao?: string | null;
    dataExpulsao?: string | null;
    problema?: string;
    problemaAtual?: string;
}

export interface AlunoTurmaResponse {
    inscricaoAtiva: boolean;
    id: string;
    nome: string;
    fotoPerfilUrl: string | null;
    matricula: string | null;
}

interface Pagina<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    number: number;
    size: number;
}

export const inscricaoService = {
    async listarMinhasTurmas(): Promise<InscricaoResponse[]> {
        async function carregarInscricoes(
            ativa: boolean,
        ): Promise<InscricaoResponse[]> {
            const inscricoes: InscricaoResponse[] = [];
            let pagina = 0;
            let totalPaginas = 1;

            while (pagina < totalPaginas) {
                const response = await api.get<Pagina<InscricaoResponse>>(
                    '/api/me/turmas',
                    {
                        params: {
                            ativa,
                            page: pagina,
                            size: 100,
                        },
                    },
                );

                inscricoes.push(...response.data.content);
                totalPaginas = response.data.totalPages;
                pagina += 1;
            }

            return inscricoes;
        }

        const [ativas, inativas] = await Promise.all([
            carregarInscricoes(true),
            carregarInscricoes(false),
        ]);

        const porTurma = new Map<string, InscricaoResponse>();

        for (const inscricao of [...ativas, ...inativas]) {
            if (!porTurma.has(inscricao.turma_id)) {
                porTurma.set(inscricao.turma_id, inscricao);
            }
        }

        const inscricoes = Array.from(porTurma.values());
        const resultado: InscricaoResponse[] = [];

        // APIs anteriores não enviam o estado da turma junto da inscrição.
        // Uma inscrição ativa também pode pertencer a uma turma encerrada.
        for (let inicio = 0; inicio < inscricoes.length; inicio += 4) {
            const lote = inscricoes.slice(inicio, inicio + 4);
            resultado.push(...await Promise.all(lote.map(async inscricao => {
                if (!inscricao.ativa || typeof inscricao.turmaAtiva === 'boolean') {
                    return inscricao;
                }

                const turma = await turmaService.buscarPorId(inscricao.turma_id);
                if (typeof turma.ativa !== 'boolean') {
                    throw new Error('Não foi possível identificar o estado da turma.');
                }

                return { ...inscricao, turmaAtiva: turma.ativa };
            })));
        }

        return resultado;
    },

    async entrarEmTurma(codigoConvite: string): Promise<InscricaoResponse> {
        const response = await api.post<InscricaoResponse>(
            '/api/turmas/inscricao',
            { codigoConvite },
        );

        return response.data;
    },

    async listarAlunosDaTurma(
        turmaId: string,
        page = 0,
        size = 20,
        incluirHistorico = false,
    ): Promise<Pagina<AlunoTurmaResponse>> {
        const response = await api.get<Pagina<AlunoTurmaResponse>>(
            `/api/turmas/${turmaId}/alunos`,
            { params: { page, size, incluirHistorico } },
        );

        return response.data;
    },

    async listarTodosAlunosDaTurma(turmaId: string): Promise<AlunoTurmaResponse[]> {
        const primeiraPagina = await inscricaoService.listarAlunosDaTurma(turmaId, 0, 100);
        const alunos = [...primeiraPagina.content];

        for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina += 1) {
            const resultado = await inscricaoService.listarAlunosDaTurma(turmaId, pagina, 100);
            alunos.push(...resultado.content);
        }

        return alunos;
    },

    async sairDaTurma(turmaId: string): Promise<void> {
        await api.delete(`/api/turmas/${turmaId}/inscricao`);
    },

    async expulsarAluno(
        turmaId: string,
        alunoId: string,
    ): Promise<void> {
        await api.delete(
            `/api/turmas/${turmaId}/alunos/${alunoId}`,
        );
    },
};
