import { useQuery } from '@tanstack/react-query';
import { buscarMetricasDaTurma } from '../services/metricasTurmaService';

export function useBuscarMetricasDaTurma(turmaId: string) {
  return useQuery({
    queryKey: ['turmas', 'metricas', turmaId],
    queryFn: () => buscarMetricasDaTurma(turmaId),
    enabled: !!turmaId,
  });
}
