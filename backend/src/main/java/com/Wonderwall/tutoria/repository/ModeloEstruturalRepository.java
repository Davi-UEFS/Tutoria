package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.ModeloEstrutural;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface ModeloEstruturalRepository extends JpaRepository<ModeloEstrutural, UUID> {

    boolean existsByCodigoDisciplinaIgnoreCase(String codigoDisciplina);

    boolean existsByCodigoDisciplinaIgnoreCaseAndAtivoTrue(String codigoDisciplina);

    boolean existsByCodigoDisciplinaIgnoreCaseAndIdNot(String codigoDisciplina, UUID id);

    boolean existsByCodigoDisciplinaIgnoreCaseAndAtivoTrueAndIdNot(String codigoDisciplina, UUID id);

    Page<ModeloEstrutural> findByAtivoTrue(Pageable pageable);

    Page<ModeloEstrutural> findByNomeContainingIgnoreCaseOrCodigoDisciplinaContainingIgnoreCase(
            String nome,
            String codigoDisciplina,
            Pageable pageable
    );

    Page<ModeloEstrutural>
    findByAtivoTrueAndNomeContainingIgnoreCaseOrAtivoTrueAndCodigoDisciplinaContainingIgnoreCase(
            String nome,
            String codigoDisciplina,
            Pageable pageable
    );
}
