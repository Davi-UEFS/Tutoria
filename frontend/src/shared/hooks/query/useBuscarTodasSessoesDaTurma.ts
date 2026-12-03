import { useQuery } from '@tanstack/react-query';
import { listarTodasSessoesPorTurma } from '../../services/sessaoService.ts';


export function useBuscarTodasSessoesDaTurma(
    turmaId: string,
    atualizarAutomaticamente = false,
) {
    return useQuery({
        queryKey: ['sessoes', 'listas', 'turma', turmaId, 'completa'],
        queryFn: () => listarTodasSessoesPorTurma(turmaId),
        refetchInterval: atualizarAutomaticamente ? 5_000 : false,
        refetchOnWindowFocus: atualizarAutomaticamente ? 'always' : false,
    });
}
