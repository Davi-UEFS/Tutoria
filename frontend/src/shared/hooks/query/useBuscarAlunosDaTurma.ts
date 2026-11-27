import { useQuery } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService.ts';

export function useBuscarAlunosDaTurma(
    turmaId: string,
    page = 0,
    size = 20,
    incluirHistorico = false,
) {
    return useQuery({
        queryKey: ['alunos', 'listas', 'turma', turmaId, 'paginada', { page, size, incluirHistorico }],
        queryFn: () => inscricaoService.listarAlunosDaTurma(turmaId, page, size, incluirHistorico)
    });
}
