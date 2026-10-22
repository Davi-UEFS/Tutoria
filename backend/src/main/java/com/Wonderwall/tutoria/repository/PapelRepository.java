package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Papel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface PapelRepository extends JpaRepository<Papel, UUID> {

    Optional<Papel> findById(UUID id);

}
