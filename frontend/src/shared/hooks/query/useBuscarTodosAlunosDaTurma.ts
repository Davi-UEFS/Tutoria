import { useQuery } from '@tanstack/react-query';
import { inscricaoService } from '../../services/inscricaoService.ts';

export function useBuscarTodosAlunosDaTurma(turmaId: string) {
    return useQuery({
        queryKey: ['alunos', 'listas', 'turma', turmaId, 'completa'],
        queryFn: () => inscricaoService.listarTodosAlunosDaTurma(turmaId)
    });
}
