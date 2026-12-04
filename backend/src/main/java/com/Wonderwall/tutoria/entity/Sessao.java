package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "sessao")
@Getter
@Setter
public class Sessao {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "problema_id", nullable = false)
    private Problema problema;

    @Column(name = "data_planejada", nullable = false)
    private LocalDate dataPlanejada;

    @Column(name = "horario_chamada_realizada")
    private LocalDateTime horarioChamadaRealizada;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private StatusSessao status;

    @Enumerated(EnumType.STRING)
    @Column(name = "modelo_avaliacao")
    private ModeloAvaliacao modeloAvaliacao;

    @Column(name = "observacao_geral")
    private String observacaoGeral;

    @Column(name = "habilita_autoavaliacao", nullable = false)
    private boolean habilitaAutoavaliacao;

    @Column(name = "habilita_avaliacao_pares", nullable = false)
    private boolean habilitaAvaliacaoPares;

    @Column(name = "autoavaliacao_aberta", columnDefinition = "boolean not null default false")
    private boolean autoavaliacaoAberta;

    @Column(name = "avaliacao_pares_aberta", columnDefinition = "boolean not null default false")
    private boolean avaliacaoParesAberta;

    @Column(name = "peso_nota_tutor", nullable = false)
    private double pesoNotaTutor;

    @Column(name = "peso_autoavaliacao", nullable = false)
    private double pesoAutoavaliacao;

    @Column(name = "peso_avaliacao_pares", nullable = false)
    private double pesoAvaliacaoPares;

    @Column(name = "bonus_papel_maximo", precision = 4, scale = 2)
    private BigDecimal bonusPapelMaximo;

}
