package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

@Entity
@Table(name = "inscricao",
    uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_inscricao_aluno_turma",
                columnNames = {"aluno_id","turma_id"}
        )
    })
@Getter @Setter
public class Inscricao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aluno_id", nullable = false)
    private Usuario aluno;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "turma_id", nullable = false)
    private Turma turma;

    @Column(nullable = false)
    private Boolean ativa;

    @Column(name = "data_ingresso", nullable = false)
    private LocalDate dataIngresso;

    @Column(name = "data_remocao")
    private LocalDate dataRemocao;

    @Column(name = "data_expulsao")
    private LocalDate dataExpulsao;

    @PrePersist
    protected void prePersist() {
        if (dataIngresso == null) {
            dataIngresso = LocalDate.now(ZoneId.of("America/Sao_Paulo")); // Seta horário do Brasil
        }
    }
}
