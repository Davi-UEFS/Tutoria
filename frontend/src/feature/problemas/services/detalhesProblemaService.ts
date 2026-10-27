import { api } from '../../../shared/services/api';
import { chamadaService } from '../../chamada/services/chamadaService';
import type { Sessao } from '../../sessoes/services/sessaoService';

export interface IndicadoresProblema {
  media: number | null;
  frequencia: number | null;
  avisos: string[];
}

interface HistoricoTurma {
  alunos: {
    problemas: { problemaId: string; notas: { resumo: { mediaFinal: number | null } } }[];
  }[];
}

export const detalhesProblemaService = {
  async carregarIndicadores(turmaId: string, problemaId: string, sessoes: Sessao[]): Promise<IndicadoresProblema> {
    const avisos: string[] = [];
    const [notas, frequencia] = await Promise.allSettled([
      api.get<HistoricoTurma>(`/api/turmas/${encodeURIComponent(turmaId)}/historico-desempenho`).then(({ data }) => {
          const medias = data.alunos.flatMap(aluno => aluno.problemas)
            .filter(problema => problema.problemaId === problemaId)
            .map(problema => problema.notas.resumo.mediaFinal)
            .filter((nota): nota is number => nota !== null);
          return medias.length ? medias.reduce((soma, nota) => soma + nota, 0) / medias.length : null;
        }),
      (async () => {
          const participacoes = [];
          const concluidas = sessoes.filter(sessao => sessao.status === 'CONCLUIDA');
          for (let inicio = 0; inicio < concluidas.length; inicio += 4) {
            const chamadas = await Promise.all(concluidas.slice(inicio, inicio + 4).map(sessao => chamadaService.obterChamada(sessao.id)));
            participacoes.push(...chamadas.flatMap(chamada => chamada.participacoes));
          }
          return participacoes.length ? participacoes.filter(item => item.presente).length / participacoes.length * 100 : null;
        })(),
    ]);
    if (notas.status === 'rejected') avisos.push('Não foi possível carregar a média do problema.');
    if (frequencia.status === 'rejected') avisos.push('Não foi possível carregar a frequência do problema.');
    return {
      media: notas.status === 'fulfilled' ? notas.value : null,
      frequencia: frequencia.status === 'fulfilled' ? frequencia.value : null,
      avisos,
    };
  },
};
