import { useQuery } from '@tanstack/react-query';
import { buscarSessao } from '../../services/sessaoService.ts';

export function useBuscarSessaoPorId(
    sessaoId: string,
    atualizarAutomaticamente = false,
) {
    return useQuery({
        queryKey: ['sessoes', 'detalhes', sessaoId],
        queryFn: () => buscarSessao(sessaoId),
        refetchInterval: atualizarAutomaticamente ? 5_000 : false,
        refetchOnWindowFocus: atualizarAutomaticamente ? 'always' : false
    });
}
