import { useQuery } from '@tanstack/react-query';
import { buscarProblemasPorTurma } from '../../services/problemasService.ts';

export function useBuscarProblemasDaTurma(turmaId: string) {
    return useQuery({
        queryKey: ['problemas', 'listas', 'turma', turmaId],
        queryFn: () => buscarProblemasPorTurma(turmaId)
    });
}
