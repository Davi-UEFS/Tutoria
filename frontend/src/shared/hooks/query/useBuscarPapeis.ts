import { useQuery } from '@tanstack/react-query';
import { chamadaService } from '../../services/chamadaService.ts';

export function useBuscarPapeis() {
    return useQuery({
        queryKey: ['papeis', 'listas'],
        queryFn: () => chamadaService.listarPapeis()
    });
}
