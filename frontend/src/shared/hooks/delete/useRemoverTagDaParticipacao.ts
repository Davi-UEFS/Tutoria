import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tagService } from '../../services/tagService.ts';

export function useRemoverTagDaParticipacao() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ participacaoId, tagId }: { participacaoId: string; tagId: string }) =>
            tagService.remover(participacaoId, tagId),
        onSuccess: async (_resultado, { participacaoId }) => {
            await queryClient.invalidateQueries({
                queryKey: ['tags', 'listas', 'participacao', participacaoId],
            });
        },
    });
}
