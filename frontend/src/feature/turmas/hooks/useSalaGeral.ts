import { useEffect, useState } from 'react';
import { buscarTurma } from '../../../shared/services/salaGeralService';
import { buscarMetricasDaTurma } from '../services/metricasTurmaService';
import type { SalaGeralData } from '../types/salaGeral';

export function useSalaGeral(turmaId?: string) {
  const [data, setData] = useState<SalaGeralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!turmaId) {
      setErro('Turma não informada.');
      setLoading(false);
      return;
    }

    let cancelado = false;
    setLoading(true);
    setErro(null);
    setData(null);

    Promise.all([buscarTurma(turmaId), buscarMetricasDaTurma(turmaId)])
      .then(([turma, metricas]) => {
        if (!cancelado) setData({ turma, metricas });
      })
      .catch((e: unknown) => {
        if (!cancelado) setErro(e instanceof Error ? e.message : 'Erro ao carregar a turma.');
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
  }, [turmaId]);

  return { data, loading, erro };
}
