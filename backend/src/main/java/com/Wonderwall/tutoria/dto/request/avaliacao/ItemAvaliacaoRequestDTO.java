package com.Wonderwall.tutoria.dto.request.avaliacao;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record ItemAvaliacaoRequestDTO(
        @NotNull(message = "O ID do critério modelo é obrigatório")
        UUID criterioModeloId,

        @NotNull(message = "O nível de ordem é obrigatório")
        Integer nivelOrdem


) {}
