import type { CriterioConfigurado } from '../turmas/services/turmaService';

export interface AlunoAvaliacao {
  id: string;
  nome: string;
  fotoUrl?: string;
  presente: boolean;
  cargo: string;
  tags: string[];
}

export interface AvaliacaoNavigationState {
  turmaNome?: string;
  dataPlanejada?: string;
  horarioChamadaRealizada?: string | null;
  alunos?: AlunoAvaliacao[];
  criterios?: CriterioConfigurado[];
  modeloNome?: string;
}
