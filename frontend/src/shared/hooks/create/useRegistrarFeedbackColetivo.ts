import { useMutation, useQueryClient } from '@tanstack/react-query';
import { feedbackColetivoService } from '../../services/feedbackColetivoService.ts';

export function useRegistrarFeedbackColetivo() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ problemaId, texto }: { problemaId: string; texto: string }) =>
            feedbackColetivoService.registrar(problemaId, texto),
        onSuccess: async (feedback, { problemaId }) => {
            await queryClient.cancelQueries({ queryKey: ['problemas', 'feedback', problemaId] });
            queryClient.setQueryData(['problemas', 'feedback', problemaId], feedback);
        },
    });
}
