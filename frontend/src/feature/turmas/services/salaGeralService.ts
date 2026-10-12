import type { MetricasSala, TurmaSala } from '../types/salaGeral';
import { turmaService } from './turmaService';

// O back não tem campo de semestre: derivado da data de início (jan–jun = .1, jul–dez = .2).
function calcularSemestre(dataInicio: string): string {
  const [ano, mes] = dataInicio.split('-').map(Number);
  return `${ano}.${mes <= 6 ? 1 : 2}`;
}

// ✅ CONECTADO AO BACK (GET /api/turmas/{id}, via turmaService)
export async function buscarTurma(turmaId: string): Promise<TurmaSala> {
  const t = await turmaService.buscarPorId(turmaId);
  return {
    id: t.id,
    nome: t.nome,
    semestre: calcularSemestre(t.dataInicioPeriodo),
    ativa: t.ativa,
    codigoConvite: t.codigoConvite ?? null,
    linkAcesso: t.linkAcesso ?? null,
    professorNome: t.professorNome ?? '',
  };
}

// 🔌 PONTO DE CONEXÃO PARA OS COLEGAS
// Hoje devolve dados de exemplo (os mesmos do design). Quando o back tiver as métricas
// (média, presença, sessões concluídas, evolução por problema e distribuição de desempenho),
// troque o corpo desta função por uma chamada ao endpoint criado (ex.: um método novo no
// turmaService usando `api.get(...)` com `getHeaders()`) e, se o JSON vier diferente,
// converta aqui para o formato de `MetricasSala`. Nenhum componente precisa mudar.
export async function buscarMetricasSala(_turmaId: string): Promise<MetricasSala> {
  return {
    mediaTurma: 8.4,
    presenca: 96,
    sessoesConcluidas: 12,
    evolucao: {
      ordemProblemas: ['P1', 'P2', 'P3'],
      pontos: [
        { rotulo: 'P1', nota: 8.1 },
        { rotulo: 'P2', nota: 8.6 },
      ],
    },
    distribuicao: { totalAlunos: 5, altaQtd: 3, mediaQtd: 2, baixaQtd: 0 },
  };
}