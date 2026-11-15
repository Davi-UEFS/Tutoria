import { useQuery } from '@tanstack/react-query';
import { chamadaService } from '../../services/chamadaService.ts';

export function useBuscarChamada(sessaoId: string) {
    return useQuery({
        queryKey: ['chamadas', 'detalhes', sessaoId],
        queryFn: () => chamadaService.obterChamada(sessaoId)
    });
}
