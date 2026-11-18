import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tagService } from '../../services/tagService.ts';

export function useExcluirTag() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (tagId: string) => tagService.excluir(tagId),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['tags', 'listas', 'tutor'] });
        },
    });
}
