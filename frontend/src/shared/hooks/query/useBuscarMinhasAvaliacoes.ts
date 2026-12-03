import { useQuery } from '@tanstack/react-query';
import { autoavaliacaoService } from '../../services/autoavaliacaoService.ts';

export function useBuscarMinhasAvaliacoes(
    userId: string,
    sessaoId: string,
    enabled = true,
    atualizarAutomaticamente = false,
) {
    return useQuery({
        queryKey: ['avaliacoes', 'detalhes', 'sessao', sessaoId, 'minhas', userId],
        queryFn: () => autoavaliacaoService.consultarMinhasAvaliacoes(sessaoId),
        staleTime: 0,
        refetchOnMount: true,
        refetchOnWindowFocus: true,
        refetchInterval: atualizarAutomaticamente ? 5_000 : false,
        enabled: enabled,
    });
}
