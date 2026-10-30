package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "turma_criterio_config")
@Getter
@Setter
public class TurmaCriterioConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // Relacionamento com a entidade Turma
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "turma_id", nullable = false)
    private Turma turma;

    // Relacionamento com a entidade CriterioModelo
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "criterio_modelo_id", nullable = false)
    private CriterioModelo criterioModelo;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal peso;

    @Column(name = "eh_bonus", nullable = false)
    private Boolean ehBonus = false;

    // Relacionamento com a entidade TurmaRubricaConfig
    @OneToMany(mappedBy = "turmaCriterioConfig", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("nivelOrdem ASC")
    private List<TurmaRubricaConfig> rubricas = new ArrayList<>();

    public void adicionarRubrica(TurmaRubricaConfig rubrica) {
        rubricas.add(rubrica);
        rubrica.setTurmaCriterioConfig(this);
    }
}