package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ParticipacaoSessaoRepository extends JpaRepository<ParticipacaoSessao, UUID> {
    Optional<ParticipacaoSessao> findBySessao_IdAndAluno_Id(UUID sessaoId, UUID alunoId);
    List<ParticipacaoSessao> findBySessao_Id(UUID sessaoId);
    List<ParticipacaoSessao> findBySessao_Problema_IdAndAluno_Id(UUID problemaId, UUID alunoId);

    List<ParticipacaoSessao> findBySessao_Problema_IdAndAluno_IdAndSessao_Status_Concluida(
            UUID problemaId, UUID alunoId);

    List<ParticipacaoSessao> findBySessao_Problema_Turma_IdAndAluno_IdAndSessao_Status_Concluida(
            UUID turmaId, UUID alunoID
    );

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

    List<ParticipacaoSessao>
    findByAluno_IdAndSessao_StatusAndSessao_HorarioChamadaRealizadaIsNotNull(
            UUID alunoId,
            StatusSessao status
    );

    List<ParticipacaoSessao> findByAluno_IdAndSessao_Status_Concluida(UUID alunoId);
}
