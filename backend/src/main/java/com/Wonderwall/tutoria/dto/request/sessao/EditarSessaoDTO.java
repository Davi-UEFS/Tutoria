package com.Wonderwall.tutoria.dto.request.sessao;

import com.Wonderwall.tutoria.entity.StatusSessao;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record EditarSessaoDTO(

        UUID problema,

        LocalDate data,

        StatusSessao status,

        @NotNull(message = "É obrigatório informar se a autoavaliação está ativa")
        boolean autoavaliacao,

        @NotNull(message = "É obrigatório informar se a avaliação por pares está ativa")
        boolean avaliacaoPares,

        String observacaoGeral


) {


}
