import { useQuery } from '@tanstack/react-query';
import { tagService } from '../../services/tagService.ts';

export function useBuscarTagsDoTutor(
    userId: string,
    page = 0,
    size = 10,
    enabled = true,
) {
    return useQuery({
        queryKey: ['tags', 'listas', 'tutor', userId, { page, size }],
        queryFn: () => tagService.listar(page, size),
        enabled: enabled && Boolean(userId),
    });
}
