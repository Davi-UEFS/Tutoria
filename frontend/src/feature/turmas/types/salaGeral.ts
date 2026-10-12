// Dados da tela "Sala Geral" do professor.
// `TurmaSala` vem do back (TurmaResponseDTO). `MetricasSala` ainda é mock (ver services/salaGeralService.ts).

export interface TurmaSala {
  id: string;
  nome: string;
  semestre: string; // ex.: "2026.2"
  ativa: boolean;
  codigoConvite: string | null;
  linkAcesso: string | null;
  professorNome: string;
}

export interface PontoEvolucao {
  rotulo: string; // ex.: "P1"
  nota: number;   // ex.: 8.1
}

export interface MetricasSala {
  mediaTurma: number;
  presenca: number; // 0 a 100
  sessoesConcluidas: number;
  evolucao: {
    ordemProblemas: string[]; // ex.: ["P1", "P2", "P3"]
    pontos: PontoEvolucao[];  // só os problemas que já têm nota
  };
  distribuicao: {
    totalAlunos: number;
    altaQtd: number;  // nota >= 8,5
    mediaQtd: number; // 7,0 a 8,4
    baixaQtd: number; // < 7,0
  };
}

export interface SalaGeralData {
  turma: TurmaSala;
  metricas: MetricasSala;
}