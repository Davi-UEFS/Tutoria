// Dados reais da tela "Sala Geral" do professor, carregados de TurmaResponseDTO.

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
  rotulo: string;
  nota: number;
}

export interface MetricasSala {
  mediaTurma: number;
  presenca: number;
  sessoesConcluidas: number;
  evolucao: {
    ordemProblemas: string[];
    pontos: PontoEvolucao[];
  };
  distribuicao: {
    totalAlunos: number;
    altaQtd: number;
    mediaQtd: number;
    baixaQtd: number;
  };
}

export interface SalaGeralData {
  turma: TurmaSala;
}