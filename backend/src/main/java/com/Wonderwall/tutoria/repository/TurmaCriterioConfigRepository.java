package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.TurmaCriterioConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TurmaCriterioConfigRepository extends JpaRepository<TurmaCriterioConfig, UUID> {
    // Método para buscar todos os TurmaCriterioConfig por turmaId
    List<TurmaCriterioConfig> findByTurmaId(UUID turmaId);

    // Método para deletar todos os TurmaCriterioConfig por turmaId
    void deleteByTurmaId(UUID turmaId);

    boolean existsByCriterioModeloModeloEstruturalId(UUID criterioModeloModeloEstruturalId);

    List<TurmaCriterioConfig> findByTurma_Id(UUID turmaId);


}