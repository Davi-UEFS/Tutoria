import { useQuery } from '@tanstack/react-query';
import { buscarHistoricoDesempenho } from '../services/historicoDesempenhoService';

export function useBuscarHistoricoDesempenho(turmaId: string, enabled = true) {
  return useQuery({
    queryKey: ['turmas', 'historico-desempenho', turmaId],
    queryFn: () => buscarHistoricoDesempenho(turmaId),
    enabled: Boolean(turmaId) && enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
