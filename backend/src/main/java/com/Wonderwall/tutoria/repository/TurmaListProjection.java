package com.Wonderwall.tutoria.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public interface TurmaListProjection {
    UUID getId();
    String getNome();
    String getNomeDisciplina();
    UUID getProfessorId();
    String getProfessorNome();
    LocalDate getDataInicioPeriodo();
    LocalDate getDataFimPeriodo();
    Integer getCargaHoraria();
    String getCodigoConvite();
    Boolean getAtiva();
    Boolean getBloqueada();
    Boolean getAutoavaliacao();
    Boolean getAvaliacaoPares();
    Double getPesoTutor();
    Double getPesoAutovaliacao();
    Double getPesoAvaliacaoPares();
    LocalDateTime getCriacao();
}
