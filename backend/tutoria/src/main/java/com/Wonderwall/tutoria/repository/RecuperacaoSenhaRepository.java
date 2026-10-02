package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.RecuperacaoSenha;
import com.Wonderwall.tutoria.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface RecuperacaoSenhaRepository
        extends JpaRepository<RecuperacaoSenha, UUID> {

    Optional<RecuperacaoSenha> findByUsuario(Usuario usuario);
}