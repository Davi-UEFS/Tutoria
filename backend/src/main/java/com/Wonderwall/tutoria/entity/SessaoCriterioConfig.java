package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Getter
@Setter
@Table(name = "sessao_criterio_config", uniqueConstraints = {
        @UniqueConstraint(
                name = "uk_sessao_criterio_config",
                columnNames = {"sessao_id", "turma_criterio_config_id"}
        )
})
public class SessaoCriterioConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sessao_id", nullable = false)
    private Sessao sessao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "turma_criterio_config_id", nullable = false)
    private TurmaCriterioConfig turmaCriterioConfig;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal peso;
}
