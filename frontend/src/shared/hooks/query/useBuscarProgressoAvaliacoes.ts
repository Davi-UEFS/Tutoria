import { useQuery } from '@tanstack/react-query';
import { autoavaliacaoService } from '../../services/autoavaliacaoService.ts';

export function useBuscarProgressoAvaliacoes(
    sessaoId: string,
    enabled = true,
    atualizarAutomaticamente = false,
) {
    return useQuery({
        queryKey: ['avaliacoes', 'progresso', 'sessao', sessaoId],
        queryFn: () => autoavaliacaoService.consultarProgresso(sessaoId),
        enabled,
        refetchInterval: atualizarAutomaticamente ? 5_000 : false,
        refetchOnWindowFocus: atualizarAutomaticamente ? 'always' : true,
    });
}
