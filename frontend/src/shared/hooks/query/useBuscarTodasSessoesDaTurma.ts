import { useQuery } from '@tanstack/react-query';
import { listarTodasSessoesPorTurma } from '../../services/sessaoService.ts';


export function useBuscarTodasSessoesDaTurma(turmaId: string) {
    return useQuery({
        queryKey: ['sessoes', 'listas', 'turma', turmaId, 'completa'],
        queryFn: () => listarTodasSessoesPorTurma(turmaId),
    });
}
