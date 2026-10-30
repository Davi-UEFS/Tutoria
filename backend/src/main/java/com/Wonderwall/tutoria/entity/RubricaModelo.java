package com.Wonderwall.tutoria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "rubrica_modelo")
@Getter
@Setter
public class RubricaModelo {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "criterio_modelo_id", nullable = false)
    private CriterioModelo criterioModelo;

    @Column(name = "nivel_ordem", nullable = false)
    private Integer nivelOrdem;

    @Column(name = "descricao_padrao", nullable = false, columnDefinition = "TEXT")
    private String descricaoPadrao;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal percentual;
}
