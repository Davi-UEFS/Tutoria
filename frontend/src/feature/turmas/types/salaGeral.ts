
import type { Sessao } from '../../../shared/services/sessaoService';
import type { ChamadaResponse } from '../../../shared/services/chamadaService';
import type { AvaliacaoAlunoResponse } from '../../../shared/services/avaliacaoService';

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
  avaliacoes: number;
  nota: number;
}

export interface MetricasSala {
  mediaTurma: number;
  presenca: number;
  coberturaAvaliacao: number;
  faltasJustificadas: number;
  faltasNaoJustificadas: number;
  sessoesConcluidas: number;
  sessoesPlanejadas: number;
  sessoesTotais: number;
  alunos: number;
  alunosAvaliados: number;
  evolucao: {
    pontos: PontoEvolucao[];
  };
  distribuicao: {
    totalAlunos: number;
    totalAvaliados: number;
    altaQtd: number;
    mediaQtd: number;
    baixaQtd: number;
  };
  criterios: {
    criterioModeloId: string;
    nome: string;
    mediaPercentual: number;
    avaliacoes: number;
  }[];
}

export interface ResultadoSessao {
  sessao: Sessao;
  chamada: ChamadaResponse;
  avaliacoes: AvaliacaoAlunoResponse[];
}

export interface SalaGeralData {
  turma: TurmaSala;
  metricas: MetricasSala;
}