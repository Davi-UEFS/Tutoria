package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Problema;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ProblemaRepository extends JpaRepository<Problema, UUID> {

    List<Problema> findByTurmaId(UUID turmaId);
    List<Problema> findByTurmaIdAndAtivoTrue(UUID turmaId);
}
