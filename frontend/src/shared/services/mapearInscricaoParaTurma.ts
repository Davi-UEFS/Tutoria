import type { Turma } from '../../feature/alunos/types';
import type { InscricaoResponse } from './inscricaoService';

export function mapearInscricaoParaTurma(
    inscricao: InscricaoResponse,
): Turma {
    return {
        id: inscricao.turma_id,
        nome: inscricao.nomeDisciplina || inscricao.nomeTurma || 'Turma sem nome',
        tutor: inscricao.tutorNome || 'Tutor não informado',
        problemaAtual: inscricao.problemaAtual || inscricao.problema || 'Não disponível',
        status: inscricao.ativa ? 'ativo' : 'finalizado',
    };
}
