import { useQuery } from '@tanstack/react-query';
import { listarSessoesPorProblema } from '../../services/sessaoService.ts';

export function useBuscarSessoesDoProblema(
    problemaId: string,
    page = 0,
    size = 10,
    enabled = true,
) {
    return useQuery({
        queryKey: ['sessoes', 'listas', 'problema', problemaId, 'paginada', { page, size }],
        queryFn: () =>
            listarSessoesPorProblema(problemaId, page, size),
        enabled: enabled,
    });
}
