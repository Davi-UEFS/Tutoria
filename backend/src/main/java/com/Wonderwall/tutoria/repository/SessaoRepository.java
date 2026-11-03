package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface SessaoRepository extends JpaRepository<Sessao, UUID> {

    boolean existsByStatus(StatusSessao status);

    boolean existsByProblemaId(UUID problemaId);

    boolean existsByProblemaIdAndStatus(UUID problemaId, StatusSessao status);

    boolean existsByProblemaIdAndStatusNot(UUID problemaId, StatusSessao status);

    boolean existsByProblemaIdAndStatusAndIdNot(
            UUID problemaId,
            StatusSessao status,
            UUID sessaoId
    );

    boolean existsByProblemaIdAndDataPlanejada(
            UUID problemaId,
            LocalDate dataPlanejada
    );

    boolean existsByProblemaIdAndDataPlanejadaAndIdNot(
            UUID problemaId,
            LocalDate dataPlanejada,
            UUID sessaoId
    );

    boolean existsByProblemaIdAndDataPlanejadaAndStatusNotAndIdNot(
            UUID problemaId,
            LocalDate dataPlanejada,
            StatusSessao status,
            UUID sessaoId
    );

    boolean existsByProblemaIdAndDataPlanejadaAndStatusNot(
            UUID problemaId,
            LocalDate dataPlanejada,
            StatusSessao status
    );

    List<Sessao> findByProblema_Id(UUID problemaId);

    @EntityGraph(attributePaths = "problema")
    Page<Sessao> findByProblema_Turma_IdAndStatus(UUID problemaTurmaId, StatusSessao status,
                                                  Pageable pageable);

    @EntityGraph(attributePaths = "problema")
    Page<Sessao> findByProblema_Turma_Id(UUID problemaTurmaId, Pageable pageable);

    @EntityGraph(attributePaths = "problema")
    Page<Sessao> findByProblema_IdAndStatus(UUID problemaId, StatusSessao status, Pageable pageable);

    @EntityGraph(attributePaths = "problema")
    Page<Sessao> findByProblema_Id(UUID problemaId, Pageable pageable);

    @EntityGraph(attributePaths = "problema")
    Page<Sessao> findByProblema_Turma_IdAndStatusNot(
            UUID turmaId,
            StatusSessao status,
            Pageable pageable);

    @EntityGraph(attributePaths = "problema")
    Page<Sessao> findByProblema_IdAndStatusNot(
            UUID problemaId,
            StatusSessao status,
            Pageable pageable);

    @EntityGraph(attributePaths = "problema")
    Page<Sessao> findByProblema_Turma_IdAndDataPlanejadaBeforeAndStatusIn(
            UUID turmaId,
            LocalDate dataAntesDe,
            List<StatusSessao> status,
            Pageable pageable
    );
}
