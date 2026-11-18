import type { TurmaSala } from '../../feature/turmas/types/salaGeral';
import { turmaService, type TurmaResponseDTO } from './turmaService';

// O back não tem campo de semestre: derivado da data de início (jan–jun = .1, jul–dez = .2).
function calcularSemestre(dataInicio: string): string {
  const [ano, mes] = dataInicio.split('-').map(Number);
  return `${ano}.${mes <= 6 ? 1 : 2}`;
}

export function mapearTurmaParaSala(t: TurmaResponseDTO): TurmaSala {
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

// ✅ CONECTADO AO BACK (GET /api/turmas/{id}, via turmaService)
export async function buscarTurma(turmaId: string): Promise<TurmaSala> {
  return mapearTurmaParaSala(await turmaService.buscarPorId(turmaId));
}
