import { useQuery } from '@tanstack/react-query';
import { turmaService } from '../services/turmaService';

export function useBuscarTurmaPorId(turmaId: string) {
    return useQuery({
        queryKey: ['turmas', 'detalhes', turmaId],
        queryFn: () => turmaService.buscarPorId(turmaId)
    });
}
