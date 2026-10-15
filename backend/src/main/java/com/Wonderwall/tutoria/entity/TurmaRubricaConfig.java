package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "turma_rubrica_config")
@Getter
@Setter
public class TurmaRubricaConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // Relacionamento com a entidade TurmaCriterioConfig
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "turma_criterio_config_id", nullable = false)
    private TurmaCriterioConfig turmaCriterioConfig;

    // Relacionamento com a entidade RubricaModelo
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rubrica_modelo_id")
    private RubricaModelo rubricaModelo;

    @Column(name = "nivel_ordem", nullable = false)
    private Integer nivelOrdem;

    @Column(name = "descricao_customizada", nullable = false, columnDefinition = "TEXT")
    private String descricaoCustomizada;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal percentual;
}