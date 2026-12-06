package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Notificacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.time.LocalDateTime;
import java.util.UUID;

public interface NotificacaoRepository extends JpaRepository<Notificacao, UUID> {

    List<Notificacao> findTop50ByDestinatario_IdOrderByCriadaEmDesc(UUID destinatarioId);

    Optional<Notificacao> findByIdAndDestinatario_Id(UUID id, UUID destinatarioId);

    long countByDestinatario_IdAndVisualizadaEmIsNull(UUID destinatarioId);

    @Modifying
    @Query("""
            update Notificacao n
            set n.visualizadaEm = :visualizadaEm
            where n.destinatario.id = :alunoId
              and n.visualizadaEm is null
            """)
    int marcarNaoVisualizadasComoVisualizadas(
            @Param("alunoId") UUID alunoId,
            @Param("visualizadaEm") LocalDateTime visualizadaEm
    );
}
