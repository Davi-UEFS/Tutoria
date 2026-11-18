import { useQuery } from '@tanstack/react-query';
import { feedbackColetivoService } from '../../services/feedbackColetivoService.ts';

export function useBuscarFeedbackColetivo(problemaId: string) {
    return useQuery({
        queryKey: ['problemas', 'feedback', problemaId],
        queryFn: () => feedbackColetivoService.consultar(problemaId)
    });
}
