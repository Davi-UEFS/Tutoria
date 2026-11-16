import { useMutation, useQueryClient } from '@tanstack/react-query';
import { salvarFeedback, type FeedbackIndividualPayload } from '../../services/feedbackIndividualService.ts';

export function useSalvarFeedbackIndividual() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ sessaoId, alunoId, dados }: {
            sessaoId: string;
            alunoId: string;
            dados: FeedbackIndividualPayload;
        }) => salvarFeedback(sessaoId, alunoId, dados),
        onSuccess: async (_resultado, dados) => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ['sessoes', 'feedback', dados.sessaoId, dados.alunoId] }),
                queryClient.invalidateQueries({ queryKey: ['chamadas', 'detalhes', dados.sessaoId] }),
            ]);
        },
    });
}
