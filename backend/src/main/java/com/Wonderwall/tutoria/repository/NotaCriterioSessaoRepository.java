package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.NotaCriterioSessao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotaCriterioSessaoRepository extends JpaRepository<NotaCriterioSessao, UUID> {

    // Metodo usado para o Upsert (atualizar se existir, criar se não)
    Optional<NotaCriterioSessao> findByParticipacaoSessao_IdAndTurmaCriterioConfig_Id(
            UUID participacaoSessaoId,
            UUID turmaCriterioConfigId
    );

    // Para buscar todas as notas de uma participação”
    List<NotaCriterioSessao> findByParticipacaoSessao_Id(UUID participacaoSessaoId);

    // Para buscar todas as notas associadas a um TurmaCriterio específico
    List<NotaCriterioSessao> findByTurmaCriterioConfig_Id(UUID turmaCriterioConfigId);

    // Para buscar todas as notas associadas a um TurmaRubrica específico
    List<NotaCriterioSessao> findByTurmaRubricaConfig_Id(UUID turmaRubricaConfigId);
}
