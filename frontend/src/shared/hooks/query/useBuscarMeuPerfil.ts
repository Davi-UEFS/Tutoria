import { useQuery } from '@tanstack/react-query';
import { alunoService } from '../../services/alunoService.ts';

export function useBuscarMeuPerfil() {
    return useQuery({
        queryKey: ['usuarios', 'detalhes', 'me'],
        queryFn: () => alunoService.buscarMeuPerfil(),
    });
}
