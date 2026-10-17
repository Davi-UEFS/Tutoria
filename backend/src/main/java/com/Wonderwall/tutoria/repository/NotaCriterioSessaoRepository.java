package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.NotaCriterioSessao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface NotaCriterioSessaoRepository extends JpaRepository<NotaCriterioSessao, UUID> {

    // Para buscar todas as notas de uma Sessão específica
    List<NotaCriterioSessao> findByParticipacaoSessao_Id(UUID participacaoSessaoId);

    // Para buscar todas as notas associadas a um TurmaCriterio específico
    List<NotaCriterioSessao> findByTurmaCriterioConfig_Id(UUID turmaCriterioConfigId);

    // Para buscar todas as notas associadas a um TurmaRubrica específico
    List<NotaCriterioSessao> findByTurmaRubricaConfig_Id(UUID turmaRubricaConfigId);
}
