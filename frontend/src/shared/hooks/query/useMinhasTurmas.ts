import { useQuery } from '@tanstack/react-query';
import { turmaService } from '../../services/turmaService';

export function useMinhasTurmas(
    userId: string,
    incluirInativas = false,
    page = 0,
    size = 10,
    enabled = true,
) {
    return useQuery({
        queryKey: [
            'turmas',
            'listas',
            'tutor',
            userId,
            { incluirInativas, page, size },
        ],
        queryFn: () =>
            turmaService.listarMinhasTurmas(incluirInativas, page, size),
        enabled: enabled && !!userId,
    });
}