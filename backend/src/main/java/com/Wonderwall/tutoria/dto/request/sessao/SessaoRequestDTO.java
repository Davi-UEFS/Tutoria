package com.Wonderwall.tutoria.dto.request.sessao;

import com.Wonderwall.tutoria.entity.StatusSessao;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record SessaoRequestDTO(

        @NotNull(message = "O ID do problema não pode ser nulo")
        UUID problema,

        @NotNull(message = "A data planejada não pode ser nula")
        LocalDate dataPlanejada,

        @NotNull(message = "O status não pode ser vazio")
        StatusSessao status,

        boolean autoavaliacao,

        boolean avaliacaoPares,
        com.Wonderwall.tutoria.entity.ModeloAvaliacao modeloAvaliacao

) {
    public SessaoRequestDTO(UUID problema, LocalDate dataPlanejada, StatusSessao status, boolean autoavaliacao, boolean avaliacaoPares) {
        this(problema, dataPlanejada, status, autoavaliacao, avaliacaoPares, null);
    }
}
