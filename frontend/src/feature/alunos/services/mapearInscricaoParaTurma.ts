import type { Turma } from '../types';
import type { InscricaoResponse } from './inscricaoService';

export function mapearInscricaoParaTurma(
    inscricao: InscricaoResponse,
): Turma {
    return {
        id: inscricao.turma_id,
        nome: inscricao.nomeDisciplina || inscricao.nomeTurma,
        tutor: inscricao.tutorNome,
        problemaAtual: 'Não disponível',
        status: inscricao.ativa ? 'ativo' : 'finalizado',
    };
}
