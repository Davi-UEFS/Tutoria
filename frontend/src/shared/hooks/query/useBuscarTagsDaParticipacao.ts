import { useQuery } from '@tanstack/react-query';
import { tagService } from '../../services/tagService.ts';

export function useBuscarTagsDaParticipacao(participacaoId: string, enabled = true) {
    return useQuery({
        queryKey: ['tags', 'listas', 'participacao', participacaoId],
        queryFn: () => tagService.listarDoAluno(participacaoId),
        enabled: enabled && Boolean(participacaoId),
    });
}
