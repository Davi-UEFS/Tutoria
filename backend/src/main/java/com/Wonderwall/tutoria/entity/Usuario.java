package com.Wonderwall.tutoria.entity;

import com.Wonderwall.tutoria.service.FotoService;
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
import java.util.UUID;


@Entity
@Table(name = "usuario")
@Getter @Setter
@AllArgsConstructor
@NoArgsConstructor
public class Usuario implements UserDetails{

    @Id
    @GeneratedValue(strategy = GenerationType.UUID) // id gerado aleatoriamente
    private UUID id;

    @Column(nullable = false) // nao pode ser nulo
    private String nome;

    @Column(nullable = false)
    private boolean ativo = true;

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

    public Usuario(FotoService fotoService) {
        this.fotoService = fotoService;
    }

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

    //conta ainda não expira
    @Override
    public boolean isAccountNonExpired() {
        return UserDetails.super.isAccountNonExpired();
    }

    //conta ainda não é bloqueada
    @Override
    public boolean isAccountNonLocked() {
        return UserDetails.super.isAccountNonLocked();
    }

    //senha ainda não expira
    @Override
    public boolean isCredentialsNonExpired() {
        return UserDetails.super.isCredentialsNonExpired();
    }

    @Override
    public boolean isEnabled() {
        return this.isAtivo();
    }
    

}