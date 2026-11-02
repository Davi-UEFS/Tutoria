package com.Wonderwall.tutoria.dto.response.sessao;

import com.Wonderwall.tutoria.entity.StatusSessao;
import java.time.LocalDate;
import java.util.UUID;

public record SessaoResponseDTO(
        UUID id,

        UUID problemaId,

        String nomeTurma,

        LocalDate dataPlanejada,

        StatusSessao status,

        boolean autoavaliacao,

        boolean avaliacaoPares
) {
}
