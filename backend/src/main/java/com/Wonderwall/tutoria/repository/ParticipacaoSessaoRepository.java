package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface ParticipacaoSessaoRepository extends JpaRepository<ParticipacaoSessao, UUID> {
    Optional<ParticipacaoSessao> findBySessao_IdAndAluno_Id(UUID sessaoId, UUID alunoId);
    List<ParticipacaoSessao> findBySessao_Id(UUID sessaoId);
    List<ParticipacaoSessao> findByAluno_Id(UUID alunoId);

    @Query("""
    select p.aluno.id
    from ParticipacaoSessao p
    where p.sessao.id = :sessaoId
      and p.presente = true
    """)
    Set<UUID> findAlunoIdsPresentes(@Param("sessaoId") UUID sessaoId);
    List<ParticipacaoSessao> findBySessao_Problema_IdAndAluno_Id(UUID problemaId, UUID alunoId);

    List<ParticipacaoSessao>
    findBySessao_Problema_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
            UUID problemaId,
            UUID alunoId,
            StatusSessao status
    );

    List<ParticipacaoSessao>
    findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
            UUID turmaId,
            UUID alunoId,
            StatusSessao status
    );

    @EntityGraph(attributePaths = {"sessao", "sessao.problema", "aluno", "papel"})
    List<ParticipacaoSessao>
    findBySessao_Problema_Turma_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
            UUID turmaId, StatusSessao status);

    List<ParticipacaoSessao>
    findByAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
            UUID alunoId,
            StatusSessao status
    );

}
