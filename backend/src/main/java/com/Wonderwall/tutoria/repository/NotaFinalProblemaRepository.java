package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.NotaFinalProblema;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface NotaFinalProblemaRepository extends JpaRepository<NotaFinalProblema, UUID> {

    // Busca a nota final de um aluno específico em um problema específico
    Optional<NotaFinalProblema> findByProblema_IdAndAluno_Id(UUID problemaId, UUID alunoId);
    List<NotaFinalProblema> findByProblema_Id(UUID problemaId);
}