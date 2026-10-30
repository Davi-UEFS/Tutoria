package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(
        name = "tag",
        uniqueConstraints = { @UniqueConstraint(
                name = "uk_tag_tutor_nome", columnNames = {"tutor_id", "nome"})})
@Getter @Setter
public class Tag {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tutor_id")
    private Usuario tutor;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false)
    private boolean ativa;
}
