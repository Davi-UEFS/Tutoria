package com.Wonderwall.tutoria.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;


@Entity
@Table(name = "usuario")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Usuario implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // id gerado aleatoriamente
    private Long id;

    @Column(nullable = false) // nao pode ser nulo
    private String nome;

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

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_"+this.getTipo().name()));
    }

    @Override
    public @Nullable String getPassword() {
        return this.getSenhaHash();
    }

    @Override
    public String getUsername() {
        return this.getEmail();
    }

    //Os métodos a seguir retornam true até que seja definido o tratamento de contas expiradas/inválidas no BD
    @Override
    public boolean isAccountNonExpired() {
        return UserDetails.super.isAccountNonExpired();
    }

    @Override
    public boolean isAccountNonLocked() {
        return UserDetails.super.isAccountNonLocked();
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return UserDetails.super.isCredentialsNonExpired();
    }

    @Override
    public boolean isEnabled() {
        return UserDetails.super.isEnabled();
    }
}