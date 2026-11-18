import { useBuscarTurmaPorId } from '../../../shared/hooks/query/useBuscarTurmaPorId';
import { mapearTurmaParaSala } from '../../../shared/services/salaGeralService';
import { useBuscarMetricasDaTurma } from './useBuscarMetricasDaTurma';
import type { SalaGeralData } from '../types/salaGeral';

export function useSalaGeral(turmaId?: string) {
  const turma = useBuscarTurmaPorId(turmaId ?? '');
  const metricas = useBuscarMetricasDaTurma(turmaId ?? '');
  const erroConsulta = turma.error ?? metricas.error;

  const data: SalaGeralData | null = turmaId && turma.data && metricas.data
    ? {
      turma: mapearTurmaParaSala(turma.data),
      metricas: metricas.data,
    }
    : null;

  return {
    data,
    loading: turma.isLoading || metricas.isLoading,
    erro: !turmaId ? 'Turma não informada.' : erroConsulta?.message ?? null,
  };
}
