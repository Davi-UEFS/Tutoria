package com.Wonderwall.tutoria.dto.request.test;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record AvaliarSessaoTestDTO(
        @NotNull UUID turmaId,
        @NotNull UUID sessaoId
) {
}
