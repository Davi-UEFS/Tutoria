package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.FeedbackColetivo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface FeedbackColetivoRepository extends JpaRepository<FeedbackColetivo, UUID> {

    Optional<FeedbackColetivo> findByProblema_Id(UUID problemaId);

    boolean existsByProblema_Id(UUID problemaId);
}
