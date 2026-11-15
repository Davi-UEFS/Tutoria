import { useEffect, useState } from 'react';
import { buscarTurma } from '../../../shared/services/salaGeralService';
import type {
  MetricasSala,
  SalaGeralData,
  ResultadoSessao,
} from '../types/salaGeral';
import { listarSessoesPorTurma, type Pagina, type Sessao } from '../../../shared/services/sessaoService';
import { chamadaService } from '../../../shared/services/chamadaService';
import { avaliacaoService, type AvaliacaoAlunoResponse } from '../../../shared/services/avaliacaoService';
import { inscricaoService } from '../../../shared/services/inscricaoService';
import { buscarProblemasPorTurma, type Problema } from '../../../shared/services/problemasService';
import { turmaService, type CriterioConfigurado } from '../../../shared/services/turmaService';
import { api } from '../../../shared/services/api';

const TAMANHO_PAGINA = 100;
const TAMANHO_LOTE = 8;

interface HistoricoTurma {
  mediaFinalTurma: number | null;
  alunos: {
    problemas: {
      problemaId: string;
      notas: {
        resumo: {
          mediaFinal: number | null;
        };
      };
    }[];
  }[];
}

async function carregarMediasPorProblema(
  turmaId: string
): Promise<{
  mediaFinalTurma: number | null;
  mediasPorProblema: Map<string, number>;
}> {
  const { data } = await api.get<HistoricoTurma>(
    `/api/turmas/${encodeURIComponent(turmaId)}/historico-desempenho`
  );

  const mediasPorProblema = new Map<string, number>();

  // Identifica todos os problemas presentes no histórico.
  const problemasIds = new Set(
    data.alunos.flatMap(aluno =>
      aluno.problemas.map(problema => problema.problemaId)
    )
  );

  for (const problemaId of problemasIds) {
    const medias = data.alunos
      .flatMap(aluno => aluno.problemas)
      .filter(problema => problema.problemaId === problemaId)
      .map(problema => problema.notas.resumo.mediaFinal)
      .filter((nota): nota is number => nota !== null);

    if (medias.length > 0) {
      const media =
        medias.reduce((soma, nota) => soma + nota, 0) / medias.length;

      mediasPorProblema.set(problemaId, media);
    }
  }

  return {
    mediaFinalTurma: data.mediaFinalTurma,
    mediasPorProblema,
  };
}

//interface ResultadoSessao {
//  sessao: Sessao;
//  chamada: ChamadaResponse;
//  avaliacoes: AvaliacaoAlunoResponse[];
//}

async function listarTodasAsPaginas<T>(
  carregarPagina: (pagina: number) => Promise<Pagina<T>>
): Promise<T[]> {
  const itens: T[] = [];
  let pagina = 0;
  let totalPaginas = 1;

  while (pagina < totalPaginas) {
    const resultado = await carregarPagina(pagina);
    itens.push(...resultado.content);
    totalPaginas = resultado.totalPages;
    pagina += 1;
  }

  return itens;
}

async function listarTodosOsAlunos(turmaId: string): Promise<number> {
  const primeiraPagina = await inscricaoService.listarAlunosDaTurma(turmaId, 0, TAMANHO_PAGINA);
  let totalAlunos = primeiraPagina.content.length;

  for (let pagina = 1; pagina < primeiraPagina.totalPages; pagina += 1) {
    const resultado = await inscricaoService.listarAlunosDaTurma(turmaId, pagina, TAMANHO_PAGINA);
    totalAlunos += resultado.content.length;
  }

  return totalAlunos;
}

async function carregarSessoesConcluidas(
  turmaId: string,
  sessoes: Sessao[]
): Promise<ResultadoSessao[]> {
  const concluidas = sessoes.filter(sessao => sessao.status === 'CONCLUIDA');
  const resultados: ResultadoSessao[] = [];

  for (let inicio = 0; inicio < concluidas.length; inicio += TAMANHO_LOTE) {
    const lote = concluidas.slice(inicio, inicio + TAMANHO_LOTE);
    resultados.push(...await Promise.all(lote.map(async sessao => {
      const chamada = await chamadaService.obterChamada(sessao.id);
      if (chamada.turmaId !== turmaId) {
        throw new Error('Uma sessão retornada não pertence à turma selecionada.');
      }

      const presentes = chamada.participacoes.filter(participacao => participacao.presente);
      const avaliacoes: AvaliacaoAlunoResponse[] = [];
      for (let inicioPresentes = 0; inicioPresentes < presentes.length; inicioPresentes += TAMANHO_LOTE) {
        const lotePresentes = presentes.slice(inicioPresentes, inicioPresentes + TAMANHO_LOTE);
        avaliacoes.push(...await Promise.all(lotePresentes.map(participacao =>
          avaliacaoService.obterAvaliacao(sessao.id, participacao.alunoId)
        )));
      }

      return { sessao, chamada, avaliacoes };
    })));
  }

  return resultados;
}

function calcularMetricas(
  sessoes: Sessao[],
  problemas: Problema[],
  resultados: ResultadoSessao[],
  alunos: number,
  criteriosConfigurados: CriterioConfigurado[],
  mediasPorProblema: Map<string, number>,
  mediaFinalTurma: number | null
): MetricasSala {
  const notasPorAluno = new Map<string, number[]>();
  const valoresPorCriterio = new Map<string, number[]>();
  const nomesCriterios = new Map(
    criteriosConfigurados.map(criterio => [criterio.criterioModeloId, criterio.nome])
  );
  let somaPresencas = 0;
  let totalParticipacoes = 0;
  let faltasJustificadas = 0;
  let faltasNaoJustificadas = 0;
  let somaNotas = 0;
  let totalNotas = 0;

  for (const resultado of resultados) {
    for (const participacao of resultado.chamada.participacoes) {
      totalParticipacoes += 1;
      if (participacao.presente) {
        somaPresencas += 1;
      } else if (participacao.faltaJustificada) {
        faltasJustificadas += 1;
      } else {
        faltasNaoJustificadas += 1;
      }
    }

    for (const avaliacao of resultado.avaliacoes) {
      const nota = avaliacao.notaComPapel;
      if (nota != null && Number.isFinite(nota)) {
        somaNotas += nota;
        totalNotas += 1;
        notasPorAluno.set(avaliacao.alunoId, [
          ...(notasPorAluno.get(avaliacao.alunoId) ?? []),
          nota,
        ]);
      }

      for (const item of avaliacao.itens) {
        if (!Number.isFinite(item.percentual)) continue;
        valoresPorCriterio.set(item.criterioModeloId, [
          ...(valoresPorCriterio.get(item.criterioModeloId) ?? []),
          item.percentual,
        ]);
      }
    }
  }

  const problemasOrdenados = [...problemas].sort((a, b) =>
    a.dataInicio.localeCompare(b.dataInicio) ||
    a.titulo.localeCompare(b.titulo)
  );

  const pontos = problemasOrdenados.flatMap(problema => {
    const media = mediasPorProblema.get(problema.id);

    if (media === undefined) return [];

    return [{
      rotulo: problema.titulo,
      problemaId: problema.id,
      avaliacoes: 0,
      nota: media,
    }];
  });

  const mediasPorAluno = [...notasPorAluno.values()].map(notas =>
    notas.reduce((total, nota) => total + nota, 0) / notas.length
  );
  const criterios = [...valoresPorCriterio.entries()]
    .map(([criterioModeloId, valores]) => ({
      criterioModeloId,
      nome: nomesCriterios.get(criterioModeloId) ?? 'Critério',
      mediaPercentual: valores.reduce((total, valor) => total + valor, 0) / valores.length,
      avaliacoes: valores.length,
    }))
    .sort((a, b) => a.mediaPercentual - b.mediaPercentual);
  const sessoesConcluidas = sessoes.filter(sessao => sessao.status === 'CONCLUIDA').length;

  return {
    mediaTurma: mediaFinalTurma ?? 0,
    presenca: totalParticipacoes ? (somaPresencas / totalParticipacoes) * 100 : 0,
    coberturaAvaliacao: somaPresencas ? (totalNotas / somaPresencas) * 100 : 0,
    faltasJustificadas,
    faltasNaoJustificadas,
    sessoesConcluidas,
    sessoesPlanejadas: sessoes.filter(sessao => sessao.status === 'PLANEJADA').length,
    sessoesTotais: sessoes.length,
    alunos,
    alunosAvaliados: mediasPorAluno.length,
    evolucao: { pontos },
    distribuicao: {
      totalAlunos: mediasPorAluno.length,
      totalAvaliados: mediasPorAluno.length,
      altaQtd: mediasPorAluno.filter(media => media >= 8.5).length,
      mediaQtd: mediasPorAluno.filter(media => media >= 7 && media < 8.5).length,
      baixaQtd: mediasPorAluno.filter(media => media < 7).length,
    },
    criterios,
  };
}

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

    Promise.all([
      buscarTurma(turmaId),

      listarTodasAsPaginas(pagina =>
        listarSessoesPorTurma(turmaId, pagina, TAMANHO_PAGINA)
      ),

      buscarProblemasPorTurma(turmaId),

      listarTodosOsAlunos(turmaId),

      turmaService.buscarConfiguracaoAvaliacao(turmaId),

      carregarMediasPorProblema(turmaId),
    ])
      .then(async ([
        turma,
        sessoes,
        problemas,
        alunos,
        criterios,
        historico,
      ]) => {
        const resultados = await carregarSessoesConcluidas(
          turmaId,
          sessoes
        );

        const metricas = calcularMetricas(
          sessoes,
          problemas,
          resultados,
          alunos,
          criterios,
          historico.mediasPorProblema,
          historico.mediaFinalTurma
        );

        if (!cancelado) {
          setData({ turma, metricas });
        }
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
