package com.Wonderwall.tutoria.dto.request.sessao;

import com.Wonderwall.tutoria.entity.StatusSessao;
import com.Wonderwall.tutoria.entity.ModeloAvaliacao;
import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

import java.time.LocalDate;
import java.util.UUID;

public record SessaoAtualizarDTO(

        @NotNull(message = "O ID da sessão não pode ser nulo")
        UUID sessao,

        @NotNull(message = "O ID do problema não pode ser nulo")
        UUID problema,

        @NotNull(message = "A data planejada não pode ser nula")
        LocalDate dataPlanejada,

        @NotNull(message = "O status não pode ser vazio")
        StatusSessao status,

        boolean autoavaliacao,

        boolean avaliacaoPares,

        @Nullable String observacaoGeral,
        @Nullable ModeloAvaliacao modeloAvaliacao


) {
    public SessaoAtualizarDTO(UUID sessao, UUID problema, LocalDate dataPlanejada, StatusSessao status, boolean autoavaliacao, boolean avaliacaoPares, String observacaoGeral) {
        this(sessao, problema, dataPlanejada, status, autoavaliacao, avaliacaoPares, observacaoGeral, null);
    }

}
