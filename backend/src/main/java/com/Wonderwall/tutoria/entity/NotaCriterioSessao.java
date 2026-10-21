package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "nota_criterio_sessao",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_nota_criterio_sessao",
                        columnNames = {"participacao_sessao_id", "turma_criterio_config_id"}
                )
        }
)

public class NotaCriterioSessao {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participacao_sessao_id", nullable = false)
    private ParticipacaoSessao participacaoSessao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "turma_criterio_config_id", nullable = false)
    private TurmaCriterioConfig turmaCriterioConfig;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "turma_rubrica_config_id", nullable = false)
    private TurmaRubricaConfig turmaRubricaConfig;

    @Column(name = "peso_criterio_momento", nullable = false, precision = 5, scale = 2)
    private BigDecimal pesoCriterioMomento;

    @Column(name = "valor_calculado", nullable = false, precision = 5, scale = 2)
    private BigDecimal valorCalculado;

}
