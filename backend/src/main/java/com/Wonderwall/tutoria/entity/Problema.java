package com.Wonderwall.tutoria.entity;

import com.Wonderwall.tutoria.entity.Turma;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name="problema")
@Getter
@Setter
public class Problema {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    //Uma turma pode ter vários problemas, mas um problema pode ser atrelado à apenas uma turma.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "turma_id", nullable = false)
    private Turma turma;

    @Column(name = "titulo", nullable = false)
    private String titulo;

    @Column(name = "data_inicio")
    private LocalDate dataInicio;

    @Column(name = "data_fim")
    private LocalDate dataFim;

    @Column(nullable = false)
    private Boolean ativo = true;

}
