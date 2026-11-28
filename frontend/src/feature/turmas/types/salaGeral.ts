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
  problemaId: string;
  sessoesComNota: number;
  nota: number;
}

export interface PontoEvolucaoSessao {
  sessaoId: string;
  dataPlanejada: string;
  problemaTitulo: string;
  nota: number;
  alunosComNota: number;
}

export interface MetricasSala {
  mediaTurma: number | null;
  presenca: number | null;
  coberturaAvaliacao: number | null;
  faltasJustificadas: number;
  faltasNaoJustificadas: number;
  sessoesConcluidas: number;
  sessoesPlanejadas: number;
  sessoesTotais: number;
  alunos: number;
  evolucao: PontoEvolucao[];
  evolucaoPorSessao?: PontoEvolucaoSessao[];
  mediasPorAluno: number[];
  criterios: {
    criterioModeloId: string;
    nome: string;
    mediaPercentual: number;
    avaliacoes: number;
  }[];
}

export interface SalaGeralData {
  turma: TurmaSala;
  metricas: MetricasSala;
}
