package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Turma;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

import java.util.Optional;
import java.util.UUID;

public interface TurmaRepository extends JpaRepository<Turma, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Turma t where t.id = :id")
    Optional<Turma> findByIdForUpdate(UUID id);

    String LIST_FIELDS = """
            select t.id as id, t.nome as nome, t.nomeDisciplina as nomeDisciplina,
                   p.id as professorId, p.nome as professorNome,
                   t.dataInicioPeriodo as dataInicioPeriodo, t.dataFimPeriodo as dataFimPeriodo,
                   t.cargaHoraria as cargaHoraria, t.codigoConvite as codigoConvite,
                   t.ativa as ativa, t.bloqueada as bloqueada,
                   t.autoavaliacao as autoavaliacao, t.avaliacaoPares as avaliacaoPares,
                   t.pesoTutor as pesoTutor, t.pesoAutovaliacao as pesoAutovaliacao,
                   t.pesoAvaliacaoPares as pesoAvaliacaoPares, t.criacao as criacao
            from Turma t join t.professor p
            """;

    @Query(LIST_FIELDS)
    Page<TurmaListProjection> findAllForList(Pageable pageable);

    @Query(LIST_FIELDS + " where t.ativa = true")
    Page<TurmaListProjection> findActiveForList(Pageable pageable);

    @Query(LIST_FIELDS + " where p.id = :professorId")
    Page<TurmaListProjection> findByProfessorForList(UUID professorId, Pageable pageable);

    @Query(LIST_FIELDS + " where p.id = :professorId and t.ativa = true")
    Page<TurmaListProjection> findActiveByProfessorForList(UUID professorId, Pageable pageable);

    // Buscar a turma pelo codigo
    Optional<Turma> findByCodigoConvite(String codigoConvite);

    // Busca turmas
    Page<Turma> findByAtivaTrue(Pageable pageable);

    // Busca turmas de um professor
    Page<Turma> findByProfessorId(UUID professorId, Pageable pageable);

    // Busca turmas ativas de um professor
    Page<Turma> findByProfessorIdAndAtivaTrue(UUID professorId, Pageable pageable);

    // Verificar se um codigo de convite ja existe
    boolean existsByCodigoConvite(String codigoConvite);

    // Verificar se um nome de turma ja existe
    boolean existsByNome(String nome);

    // Verificar se um nome de turma ja existe (no update)
    boolean existsByNomeAndIdNot(String nome, UUID id);



}
