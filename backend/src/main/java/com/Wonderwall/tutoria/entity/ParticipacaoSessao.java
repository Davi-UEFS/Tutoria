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
@Table(name = "participacao_sessao",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_participacao_sessao_aluno",
                        columnNames = {"sessao_id", "aluno_id"}
                )
        }
)
public class ParticipacaoSessao {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;


    @ManyToOne(optional = false)
    @JoinColumn(name = "sessao_id", nullable = false)
    private Sessao sessao;

    @ManyToOne(optional = false)
    @JoinColumn(name = "aluno_id", nullable = false)
    private Usuario aluno;

    @ManyToOne(optional = true)
    @JoinColumn(name = "papel_id", nullable = true)
    private Papel papel;

    // valor padrao = false
    @Column(name = "presente", nullable = false)
    private boolean presente = false;

    @Column(name = "nota_tutor_sessao")
    private BigDecimal notaTutorSessao;

    @Column(name = "nota_avaliacao_pares")
    private BigDecimal notaAvaliacaoPares;

    @Column(name = "nota_autoavaliacao")
    private BigDecimal notaAutoavaliacao;

    @Column(name = "nota_sessao_final")
    private BigDecimal notaSessaoFinal;

    @Column(name = "observacao_individual", columnDefinition = "TEXT")
    private String observacaoIndividual;
}