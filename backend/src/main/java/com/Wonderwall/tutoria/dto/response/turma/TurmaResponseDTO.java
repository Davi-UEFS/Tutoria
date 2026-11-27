package com.Wonderwall.tutoria.dto.response.turma;

import com.Wonderwall.tutoria.entity.Turma;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;
import java.math.BigDecimal;

public record TurmaResponseDTO(
        UUID id,
        String nome,
        String nomeDisciplina,
        UUID professorId,
        String professorNome,
        LocalDate dataInicioPeriodo,
        LocalDate dataFimPeriodo,
        Integer cargaHoraria,
        String codigoConvite,
        Boolean ativa,
        Boolean bloqueada,
        Boolean autoavaliacao,
        Boolean avaliacaoPares,
        Double pesoTutor,
        Double pesoAutovaliacao,
        Double pesoAvaliacaoPares,
        BigDecimal bonusPapelMaximo,
        LocalDateTime criacao,
        String linkAcesso,
        UUID modeloId
) {
    public static TurmaResponseDTO daEntidade(Turma turma, boolean exibirCodigo, UUID modeloId) {
        return new TurmaResponseDTO(
                turma.getId(),
                turma.getNome(),
                turma.getNomeDisciplina(),
                turma.getProfessor() != null ? turma.getProfessor().getId() : null,
                turma.getProfessor() != null ? turma.getProfessor().getNome() : null,
                turma.getDataInicioPeriodo(),
                turma.getDataFimPeriodo(),
                turma.getCargaHoraria(),
                exibirCodigo ? turma.getCodigoConvite() : null,
                turma.getAtiva(),
                turma.getBloqueada(),
                turma.getAutoavaliacao(),
                turma.getAvaliacaoPares(),
                turma.getPesoTutor(),
                turma.getPesoAutovaliacao(),
                turma.getPesoAvaliacaoPares(),
                turma.getBonusPapelMaximo() != null ? turma.getBonusPapelMaximo() : BigDecimal.ONE,
                turma.getCriacao(),
                null,
                modeloId
        );
    }

    public static TurmaResponseDTO daEntidade(Turma turma, String linkAcesso, boolean exibirCodigo, UUID modeloId) {
        TurmaResponseDTO base = daEntidade(turma, exibirCodigo, modeloId);
        return new TurmaResponseDTO(
                base.id(), base.nome(), base.nomeDisciplina(),
                base.professorId(), base.professorNome(),
                base.dataInicioPeriodo(), base.dataFimPeriodo(), base.cargaHoraria(),
                base.codigoConvite(), base.ativa(), base.bloqueada(),
                base.autoavaliacao(), base.avaliacaoPares(),
                base.pesoTutor(), base.pesoAutovaliacao(), base.pesoAvaliacaoPares(),
                base.bonusPapelMaximo(),
                base.criacao(), exibirCodigo ? linkAcesso : null,
                base.modeloId()
        );
    }
}
