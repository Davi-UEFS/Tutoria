package com.Wonderwall.tutoria.dto.response.notificacao;

import com.Wonderwall.tutoria.entity.TipoNotificacao;

import java.time.OffsetDateTime;
import java.util.UUID;

public record NotificacaoResponseDTO(
        UUID id,
        TipoNotificacao tipo,
        String titulo,
        String descricao,
        OffsetDateTime criadaEm,
        boolean visualizada,
        UUID sessaoId,
        UUID turmaId
) {
}
