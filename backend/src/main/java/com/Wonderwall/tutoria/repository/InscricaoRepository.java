package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Inscricao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

interface InscricaoRepository extends JpaRepository<Inscricao, UUID> {

    boolean existsByAluno_IdAndTurma_id(UUID alunoId, UUID turmaId);
}
