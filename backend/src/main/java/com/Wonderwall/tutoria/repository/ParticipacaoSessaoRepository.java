package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.ParticipacaoSessao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ParticipacaoSessaoRepository extends JpaRepository<ParticipacaoSessao, UUID> {
    Optional<ParticipacaoSessao> findBySessao_IdAndAluno_Id(UUID sessaoId, UUID alunoId);
    List<ParticipacaoSessao> findBySessao_Id(UUID sessaoId);
    List<ParticipacaoSessao> findBySessao_Problema_IdAndAluno_Id(UUID problemaId, UUID alunoId);
}
