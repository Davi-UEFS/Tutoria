import type { Turma } from '../../feature/alunos/types';
import type { InscricaoResponse } from './inscricaoService';

export function mapearInscricaoParaTurma(
    inscricao: InscricaoResponse,
): Turma {
    return {
        id: inscricao.turma_id,
        nome: inscricao.nomeTurma || inscricao.nomeDisciplina || 'Turma sem nome',
        tutor: inscricao.tutorNome || 'Tutor não informado',
        problemaAtual: inscricao.problemaAtual || inscricao.problema || 'Não disponível',
        status: inscricao.dataExpulsao
            ? 'expulso'
            : !inscricao.ativa
                ? 'saiu'
                : inscricao.turmaAtiva === false
                    ? 'finalizado'
                    : 'ativo',
    };
}
