import { useQuery } from '@tanstack/react-query';
import { turmaService } from '../../services/turmaService.ts';

export function useBuscarConfiguracaoAvaliacao(turmaId: string) {
    return useQuery({
        queryKey: ['turmas', 'detalhes', turmaId, 'configuracao-avaliacao'],
        queryFn: () => turmaService.buscarConfiguracaoAvaliacao(turmaId)
    });
}
