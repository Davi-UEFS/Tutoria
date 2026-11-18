import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tagService } from '../../services/tagService.ts';

export function useCriarTag() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (nome: string) => tagService.criar(nome),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['tags', 'listas', 'tutor'] });
        },
    });
}
