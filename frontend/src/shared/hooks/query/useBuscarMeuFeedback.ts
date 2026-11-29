import { useQuery } from '@tanstack/react-query';
import { buscarMeuFeedback } from '../../services/feedbackIndividualService.ts';

export function useBuscarMeuFeedback(
    sessaoId: string,
    userId: string,
    enabled = true,
) {
    return useQuery({
        queryKey: ['sessoes', 'feedback', sessaoId, userId],
        queryFn: () => buscarMeuFeedback(sessaoId),
        enabled,
    });
}
