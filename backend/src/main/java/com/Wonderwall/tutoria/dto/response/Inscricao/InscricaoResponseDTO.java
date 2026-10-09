package com.Wonderwall.tutoria.dto.response.Inscricao;

import com.Wonderwall.tutoria.entity.Inscricao;

import java.time.LocalDate;
import java.util.UUID;

public record InscricaoResponseDTO(
        UUID aluno_id,
        UUID turma_id,

        String tutorNome,
        String nomeTurma,
        String nomeDisciplina,

        //String problema //Colocar no DTO depois que problemas forem implementados

        LocalDate dataIngresso,
        boolean ativa
){

    public static InscricaoResponseDTO toDTO(Inscricao inscricao){

        return new InscricaoResponseDTO(
                inscricao.getAluno().getId(),
                inscricao.getTurma().getId(),
                inscricao.getTurma().getProfessor().getNome(),
                inscricao.getTurma().getNome(),
                inscricao.getTurma().getNomeDisciplina(),
                inscricao.getDataIngresso(),
                inscricao.getAtiva());
    }
}
