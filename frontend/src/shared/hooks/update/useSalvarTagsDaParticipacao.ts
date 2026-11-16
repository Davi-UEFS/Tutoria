import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tagService, type Tag } from '../../services/tagService.ts';

export function useSalvarTagsDaParticipacao() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ participacaoId, selecionadas }: { participacaoId: string; selecionadas: Tag[] }) =>
            tagService.salvarSelecao(participacaoId, selecionadas),
        onSuccess: async (tags, { participacaoId }) => {
            await queryClient.cancelQueries({
                queryKey: ['tags', 'listas', 'participacao', participacaoId],
            });
            queryClient.setQueryData(['tags', 'listas', 'participacao', participacaoId], tags);
        },
        onError: async (_erro, { participacaoId }) => {
            await queryClient.invalidateQueries({
                queryKey: ['tags', 'listas', 'participacao', participacaoId],
            });
        },
    });
}
