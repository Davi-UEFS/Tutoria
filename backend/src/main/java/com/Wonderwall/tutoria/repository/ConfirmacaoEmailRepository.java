package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.ConfirmacaoEmail;
import com.Wonderwall.tutoria.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ConfirmacaoEmailRepository extends JpaRepository<ConfirmacaoEmail, UUID> {

    Optional<ConfirmacaoEmail> findByUsuario(Usuario usuario);
}
