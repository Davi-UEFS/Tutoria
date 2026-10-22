
import { api } from '../../../shared/services/api';

export interface InscricaoResponse {
    aluno_id: string;
    turma_id: string;
    tutorNome: string;
    nomeTurma: string;
    nomeDisciplina: string;
    dataIngresso: string;
    ativa: boolean;
    problema?: string;
    problemaAtual?: string;
}

export interface AlunoTurmaResponse {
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
        const [ativas, inativas] = await Promise.all([
            api.get<Pagina<InscricaoResponse>>('/api/me/turmas', {
                params: { ativa: true, page: 0, size: 100 },
            }),
            api.get<Pagina<InscricaoResponse>>('/api/me/turmas', {
                params: { ativa: false, page: 0, size: 100 },
            }),
        ]);

        const turmasAtivas = ativas.data?.content ?? [];
        const turmasInativas = inativas.data?.content ?? [];

        const turmasMap = new Map<string, InscricaoResponse>();
        for (const inscricao of [...turmasAtivas, ...turmasInativas]) {
            if (!turmasMap.has(inscricao.turma_id)) {
                turmasMap.set(inscricao.turma_id, inscricao);
            }
        }

        return Array.from(turmasMap.values());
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
    ): Promise<Pagina<AlunoTurmaResponse>> {
        const response = await api.get<Pagina<AlunoTurmaResponse>>(
            `/api/turmas/${turmaId}/alunos`,
            { params: { page, size } },
        );

        return response.data;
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
