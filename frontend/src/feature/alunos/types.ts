export interface Turma {
  id: string;
  nome: string;
  tutor: string;
  problemaAtual: string;
  status: 'ativo' | 'finalizado';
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
