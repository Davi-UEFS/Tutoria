package com.Wonderwall.tutoria.repository;

import com.Wonderwall.tutoria.entity.Notificacao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificacaoRepository extends JpaRepository<Notificacao, UUID> {

    List<Notificacao> findTop50ByDestinatario_IdOrderByCriadaEmDesc(UUID destinatarioId);

    Optional<Notificacao> findByIdAndDestinatario_Id(UUID id, UUID destinatarioId);

    long countByDestinatario_IdAndVisualizadaEmIsNull(UUID destinatarioId);
}
