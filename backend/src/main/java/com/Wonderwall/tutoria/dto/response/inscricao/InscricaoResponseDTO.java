package com.Wonderwall.tutoria.dto.response.inscricao;

import com.Wonderwall.tutoria.entity.Inscricao;

import java.time.LocalDate;
import java.util.UUID;

public record InscricaoResponseDTO(
        UUID aluno_id,
        UUID turma_id,

        String tutorNome,
        String nomeTurma,
        String nomeDisciplina,
        String problemaAtual,

        LocalDate dataIngresso,
        boolean ativa,
        boolean turmaAtiva,
        LocalDate dataRemocao,
        LocalDate dataExpulsao
){

    public static InscricaoResponseDTO toDTO(Inscricao inscricao, String problemaAtual){

        return new InscricaoResponseDTO(
                inscricao.getAluno().getId(),
                inscricao.getTurma().getId(),
                inscricao.getTurma().getProfessor().getNome(),
                inscricao.getTurma().getNome(),
                inscricao.getTurma().getNomeDisciplina(),
                problemaAtual,
                inscricao.getDataIngresso(),
                Boolean.TRUE.equals(inscricao.getAtiva()),
                Boolean.TRUE.equals(inscricao.getTurma().getAtiva()),
                inscricao.getDataRemocao(),
                inscricao.getDataExpulsao());
    }
}
