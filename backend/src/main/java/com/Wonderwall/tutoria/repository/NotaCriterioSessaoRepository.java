package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.NotaCriterioSessao;
import com.Wonderwall.tutoria.entity.StatusSessao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    @Query("""
            select criterio.id as criterioModeloId, criterio.nomeCriterio as nome,
                   avg(n.turmaRubricaConfig.percentual) as mediaPercentual, count(n) as avaliacoes
            from NotaCriterioSessao n
            join n.turmaCriterioConfig.criterioModelo criterio
            join n.participacaoSessao p
            join p.sessao s
            where s.problema.turma.id = :turmaId
              and s.status = :status
              and s.horarioChamadaRealizada is not null
              and p.presente = true
            group by criterio.id, criterio.nomeCriterio
            order by mediaPercentual, criterio.nomeCriterio, criterio.id
            """)
    List<MediaCriterio> buscarMediasPorCriterioDaTurma(
            @Param("turmaId") UUID turmaId,
            @Param("status") StatusSessao status
    );

    interface MediaCriterio {
        UUID getCriterioModeloId();
        String getNome();
        double getMediaPercentual();
        long getAvaliacoes();
    }
}
