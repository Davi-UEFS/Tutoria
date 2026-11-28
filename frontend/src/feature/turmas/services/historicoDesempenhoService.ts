import { api } from '../../../shared/services/api';

export interface NotaHistoricoSessao {
  sessaoId: string;
  problemaId: string;
  problemaNome: string;
  sessaoData: string | null;
  notaFinal: number | null;
  notaTutor: number | null;
  notaAuto: number | null;
  notaPares: number | null;
  pesoNotaTutor: number;
  pesoNotaAutoavaliacao: number;
  pesoNotaAvaliacaoPares: number;
  notaTutorComPapel: number | null;
}

interface ResumoNotasHistorico {
  totalSessoes: number;
  sessoesComNotaFinal: number;
  mediaFinal: number | null;
  mediaTutor: number | null;
  mediaAuto: number | null;
  mediaPares: number | null;
  mediaTutorComPapel: number | null;
  possuiAjustePapel: boolean;
}

interface NotasHistorico {
  resumo: ResumoNotasHistorico;
  historico: NotaHistoricoSessao[];
}

interface AlunoHistoricoDesempenho {
  alunoId: string;
  nome: string;
  matricula: string | null;
  inscricaoAtiva: boolean;
  notasDaTurma: NotasHistorico;
  problemas: {
    problemaId: string;
    tituloProblema: string;
    notas: NotasHistorico;
  }[];
}

export interface HistoricoDesempenhoTurma {
  turmaId: string;
  mediaFinalTurma: number | null;
  alunos: AlunoHistoricoDesempenho[];
}

export async function buscarHistoricoDesempenho(turmaId: string): Promise<HistoricoDesempenhoTurma> {
  const { data } = await api.get<HistoricoDesempenhoTurma>(
    `/api/turmas/${encodeURIComponent(turmaId)}/historico-desempenho`,
  );
  return data;
}
