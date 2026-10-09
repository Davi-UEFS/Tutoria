package com.Wonderwall.tutoria.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "turma")
@Getter @Setter
public class Turma {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "professor_id", nullable = false)
    private Usuario professor;

    @Column(name = "disciplina_nome", nullable = false)
    private String nomeDisciplina;

    @Column(name = "nome", nullable = false)
    private String nome;

    @Column(name = "data_inicio_periodo", nullable = false)
    private LocalDate dataInicioPeriodo;

    @Column(name = "data_fim_periodo", nullable = false)
    private LocalDate dataFimPeriodo;

    @Column(name = "carga_horaria",nullable = false)
    private Integer cargaHoraria;

    @Column(name = "codigo_convite", nullable = false, unique = true)
    private String codigoConvite;

    @Column(nullable = false)
    private Boolean ativa = true;

    @Column(name = "configuracao_bloqueada", nullable = false)
    private Boolean bloqueada = false;

    @Column(name = "habilita_autoavaliacao_padrao", nullable = false)
    private Boolean autoavaliacao = true;

    @Column(name = "habilita_avaliacao_pares_padrao", nullable = false)
    private Boolean avaliacaoPares = true;

    @Column(name = "peso_nota_tutor_padrao",nullable = false)
    private Double pesoTutor;

    @Column(name = "peso_autoavaliacao_padrao",nullable = false)
    private Double pesoAutovaliacao;

    @Column(name = "peso_avaliacao_pares_padrao",nullable = false)
    private Double pesoAvaliacaoPares;

    @Column(name = "criado_em",nullable = false)
    private LocalDateTime criacao;

}

