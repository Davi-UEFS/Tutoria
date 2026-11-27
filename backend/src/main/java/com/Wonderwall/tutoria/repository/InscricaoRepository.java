package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Inscricao;
import com.Wonderwall.tutoria.entity.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InscricaoRepository extends JpaRepository<Inscricao, UUID> {

    boolean existsByAluno_IdAndTurma_Id(UUID alunoId, UUID turmaId);

    boolean existsByAluno_IdAndTurma_IdAndAtivaTrue(UUID alunoId, UUID turmaId);

    Optional<Inscricao> findByAluno_IdAndTurma_Id(UUID alunoId, UUID turmaId);

    @EntityGraph(attributePaths = {"aluno", "turma", "turma.professor"})
    Page<Inscricao> findByAluno_IdAndAtiva(UUID aluno_id, Boolean ativa, Pageable pageable);

    @EntityGraph(attributePaths = {"aluno", "turma", "turma.professor"})
    Page<Inscricao> findByAluno_Id(UUID aluno_id, Pageable pageable);

    @EntityGraph(attributePaths = {"aluno", "turma", "turma.professor"})
    Page<Inscricao> findByTurma_IdAndAtivaTrue(UUID turmaId, Pageable pageable);

    @EntityGraph(attributePaths = {"aluno", "turma", "turma.professor"})
    Page<Inscricao> findByTurma_IdAndAtivaTrueAndAluno_IdNot(
            UUID turmaId,
            UUID alunoId,
            Pageable pageable
    );

    boolean existsByTurmaIdAndAlunoId(UUID id, UUID idUsuarioLogado);

    void deleteByTurma_Id(UUID turmaId);

    List<Inscricao> findByTurma_IdAndAtivaTrue(UUID turmaId);

    @EntityGraph(attributePaths = {"aluno"})
    List<Inscricao> findByTurma_Id(UUID turmaId);

    @EntityGraph(attributePaths = {"aluno"})
    @Query("""
        select i from Inscricao i
        where i.turma.id = :turmaId
          and (i.ativa = true or exists (
              select p.id from ParticipacaoSessao p
              where p.aluno.id = i.aluno.id and p.sessao.problema.turma.id = :turmaId
          ))
        """)
    Page<Inscricao> findAtivasOuComParticipacaoByTurmaId(@Param("turmaId") UUID turmaId, Pageable pageable);

    List<Inscricao> findByAluno_IdAndAtivaTrue(UUID alunoId);

    UUID aluno(Usuario aluno);
}
