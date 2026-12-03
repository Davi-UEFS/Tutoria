import { useQuery } from '@tanstack/react-query';
import { listarSessoesPorTurma } from '../../services/sessaoService.ts';

export function useBuscarSessoesDaTurma(
    turmaId: string,
    page = 0,
    size = 20,
    status?: string,
    enabled: boolean = true,
    atualizarAutomaticamente = false
) {
    return useQuery({
        queryKey: ['sessoes', 'listas', 'turma', turmaId, 'paginada', { page, size, status }],
        queryFn: () => listarSessoesPorTurma(turmaId, page, size, status),
        enabled,
        refetchInterval: atualizarAutomaticamente ? 5_000 : false,
        refetchOnWindowFocus: atualizarAutomaticamente ? 'always' : false
    });
}
