package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Turma;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TurmaRepository extends JpaRepository<Turma, UUID> {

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
