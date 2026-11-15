import { useQuery } from '@tanstack/react-query';
import { alunoService } from '../../services/alunoService.ts';

export function useBuscarMeuPerfil(userId: string) {
    return useQuery({
        queryKey: ['usuarios', 'detalhes', userId],
        queryFn: () => alunoService.buscarMeuPerfil(),
    });
}
