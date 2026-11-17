import { api } from '../../../shared/services/api';
import type { MetricasSala } from '../types/salaGeral';

export async function buscarMetricasDaTurma(turmaId: string): Promise<MetricasSala> {
  const { data } = await api.get<MetricasSala>(`/api/turmas/${encodeURIComponent(turmaId)}/metricas`);
  return data;
}
