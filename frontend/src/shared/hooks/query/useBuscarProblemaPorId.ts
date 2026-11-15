import { useQuery } from '@tanstack/react-query';
import { buscarProblemaPorId } from '../../services/problemasService.ts';

export function useBuscarProblemaPorId(problemaId: string) {
    return useQuery({
        queryKey: ['problemas', 'detalhes', problemaId],
        queryFn: () => buscarProblemaPorId(problemaId)
    });
}
