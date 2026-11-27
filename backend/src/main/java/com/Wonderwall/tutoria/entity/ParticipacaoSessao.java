package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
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


    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sessao_id", nullable = false)
    private Sessao sessao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "aluno_id", nullable = false)
    private Usuario aluno;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "papel_id", nullable = true)
    private Papel papel;

    // valor padrao = false
    @Column(name = "presente", nullable = false)
    private boolean presente = false;

    @Column(name = "falta_justificada", nullable = false, columnDefinition = "boolean default false")
    private boolean faltaJustificada = false;
  
    private BigDecimal notaTutorSessao;
    
    @Column(name = "nota_avaliacao_pares")
    private BigDecimal notaAvaliacaoPares;

    @Column(name = "nota_autoavaliacao")
    private BigDecimal notaAutoavaliacao;

    private BigDecimal notaSessaoFinal;

    @Column(name = "nivel_avaliacao_papel")
    private Integer nivelAvaliacaoPapel;

    @Column(name = "bonus_papel", precision = 4, scale = 2)
    private BigDecimal bonusPapel;

    // Null em registros antigos equivale a false: as notas continuam acatadas.
    @Column(name = "excluir_autoavaliacao")
    private Boolean excluirAutoavaliacao;

    @Column(name = "excluir_avaliacao_pares")
    private Boolean excluirAvaliacaoPares;
    
    @Column(name = "observacao_individual", columnDefinition = "TEXT")
    private String observacaoIndividual;

    @Column(name = "feedback_individual", columnDefinition = "TEXT")
    private String feedbackIndividual;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "participacao_sessao_tag",
            joinColumns = @JoinColumn(name = "participacao_sessao_id"),
            inverseJoinColumns = @JoinColumn(name = "tag_id"),
            uniqueConstraints = {
                    @UniqueConstraint(
                            name = "uk_participacao_sessao_tag",
                            columnNames = {"participacao_sessao_id", "tag_id"}
                    )
            }
    )
    private Set<Tag> tags = new HashSet<>();
}
