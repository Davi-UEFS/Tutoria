import { useQuery } from '@tanstack/react-query';
import { buscarSessao } from '../../services/sessaoService.ts';

export function useBuscarSessaoPorId(sessaoId: string) {
    return useQuery({
        queryKey: ['sessoes', 'detalhes', sessaoId],
        queryFn: () => buscarSessao(sessaoId)
    });
}
