package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Sessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface SessaoRepository extends JpaRepository<Sessao, UUID> {

    boolean existsByProblema_Turma_IdAndDataPlanejadaAndStatusNot(UUID turmaId, LocalDate data, StatusSessao status);

    boolean existsByProblema_Turma_IdAndDataPlanejadaAndStatusNotAndIdNot(UUID turmaId, LocalDate data, StatusSessao status, UUID sessaoId);

    boolean existsByStatus(StatusSessao status);

    boolean existsByProblemaId(UUID problemaId);

    boolean existsByProblemaIdAndStatus(UUID problemaId, StatusSessao status);

    boolean existsByProblema_Turma_IdAndStatus(UUID turmaId, StatusSessao status);

    boolean existsByProblema_Turma_IdAndStatusAndIdNot(UUID turmaId, StatusSessao status, UUID sessaoId);

    @Query("""
            select count(s) > 0 from Sessao s
            where s.problema.id = :problemaId
              and s.status = :statusConcluida
              and (s.dataPlanejada < :dataInicio or s.dataPlanejada > :dataFim)
            """)
    boolean existeSessaoConcluidaForaDoPeriodoDoProblema(
            @Param("problemaId") UUID problemaId,
            @Param("statusConcluida") StatusSessao statusConcluida,
            @Param("dataInicio") LocalDate dataInicio,
            @Param("dataFim") LocalDate dataFim
    );

    boolean existsByProblemaIdAndStatusNot(UUID problemaId, StatusSessao status);

    @Query("""
            select count(s) > 0 from Sessao s
            where s.problema.id = :problemaId
              and s.status <> :statusArquivada
            """)
    boolean existeSessaoAtivaPorProblema(
            @Param("problemaId") UUID problemaId,
            @Param("statusArquivada") StatusSessao statusArquivada
    );

    @Query("""
            select count(s) > 0 from Sessao s
            where s.problema.id = :problemaId
              and s.status not in (:statusConcluida, :statusArquivada)
            """)
    boolean existeSessaoAtivaNaoConcluidaPorProblema(
            @Param("problemaId") UUID problemaId,
            @Param("statusConcluida") StatusSessao statusConcluida,
            @Param("statusArquivada") StatusSessao statusArquivada
    );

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

    @Query("""
            select s.status as status, count(s) as quantidade
            from Sessao s
            where s.problema.turma.id = :turmaId and s.status <> :statusExcluido
            group by s.status
            """)
    List<ContagemPorStatus> contarPorStatusNaTurma(
            @Param("turmaId") UUID turmaId,
            @Param("statusExcluido") StatusSessao statusExcluido
    );

    interface ContagemPorStatus {
        StatusSessao getStatus();
        long getQuantidade();
    }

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
