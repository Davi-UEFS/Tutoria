export interface Turma {
  id: string;
  nome: string;
  tutor: string;
  problemaAtual: string;
  status: 'ativo' | 'finalizado' | 'expulso' | 'saiu';
  codigo?: string;
}

export type TipoNotificacao = 'pendente' | 'nota' | 'info';

export interface Notificacao {
  id: string;
  tipo: TipoNotificacao;
  titulo: string;
  descricao: string;
  tempo: string;
  badgeLabel: string;
  visualizada?: boolean;
  notaValor?: string;
  acaoLabel?: string;
  acaoUrl?: string;
}

export interface UsuarioAluno {
  nome: string;
  email?: string;
  matricula?: string;
  tipo?: string;
  fotoUrl?: string;
}


export interface TurmaSala {
  id: string;
  nome: string;
  semestre: string;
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
