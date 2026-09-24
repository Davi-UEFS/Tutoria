package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;


@Entity
@Table(name = "usuario")
@Getter @Setter
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // id gerado aleatoriamente
    private UUID id;

    @Column(nullable = false) // nao pode ser nulo
    private String nome;

    @Column(nullable = false)
    private boolean ativo = true; // Todo usuário nasce ativo por padrão

    @Column(nullable = false, unique = true) // email unico
    private String email;

    @Column(name = "senha_hash", nullable = false)
    private String senhaHash;

    @Column(unique = true)
    private String matricula; // Permite NULL no banco para professores/admins

    @Column(name = "foto_perfil_url")
    private String fotoPerfilUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false)
    private Role tipo; // enum 'professor', 'aluno', 'administrador'

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

}