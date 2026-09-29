package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.CriterioModelo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface CriterioModeloRepository extends JpaRepository<CriterioModelo, UUID> {

    boolean existsByCodigoDisciplinaIgnoreCase(String codigoDisciplina);
}
