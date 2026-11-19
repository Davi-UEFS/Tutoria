package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Problema;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProblemaRepository extends JpaRepository<Problema, UUID> {

    List<Problema> findByTurmaId(UUID turmaId);
    List<Problema> findByTurmaIdAndAtivoTrue(UUID turmaId);
    Optional<Problema> findFirstByTurmaIdAndAtivoTrueAndDataInicioLessThanEqualAndDataFimGreaterThanEqualOrderByDataInicioDesc(
            UUID turmaId, LocalDate inicioLimite, LocalDate fimLimite);

    // Dois períodos se cruzam quando um começa antes do outro terminar (e vice-versa)
    @Query("""
            select count(p) > 0 from Problema p
            where p.turma.id = :turmaId
              and p.ativo = true
              and p.dataInicio <= :fim
              and p.dataFim >= :inicio
            """)
    boolean existeSobreposicao(@Param("turmaId") UUID turmaId,
                               @Param("inicio") LocalDate inicio,
                               @Param("fim") LocalDate fim);

    // Mesma checagem para edição, ignorando o próprio problema
    @Query("""
            select count(p) > 0 from Problema p
            where p.turma.id = :turmaId
              and p.id <> :problemaId
              and p.ativo = true
              and p.dataInicio <= :fim
              and p.dataFim >= :inicio
            """)
    boolean existeSobreposicaoExcetoProblema(@Param("turmaId") UUID turmaId,
                                             @Param("problemaId") UUID problemaId,
                                             @Param("inicio") LocalDate inicio,
                                             @Param("fim") LocalDate fim);
}
