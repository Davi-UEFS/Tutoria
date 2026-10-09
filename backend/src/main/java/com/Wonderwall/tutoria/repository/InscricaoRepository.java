package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface InscricaoRepository extends JpaRepository<Inscricao, UUID> {

    boolean existsByAluno_IdAndTurma_id(UUID alunoId, UUID turmaId);

    Optional<Inscricao> findByAluno_IdAndTurma_Id(UUID alunoId, UUID turmaId);
}
