import { useQuery } from '@tanstack/react-query';
import { turmaService } from '../../services/turmaService.ts';

export function useMinhasTurmas(
    userId: string,
    incluirInativas = false,
    page = 0,
    size = 10,
) {
    return useQuery({
        queryKey: ['turmas', 'listas', 'tutor', userId, { incluirInativas, page, size }],
        queryFn: () =>
            turmaService.listarMinhasTurmas(incluirInativas, page, size),
    });
}
