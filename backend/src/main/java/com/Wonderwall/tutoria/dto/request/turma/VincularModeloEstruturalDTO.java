package com.Wonderwall.tutoria.dto.request.turma;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record VincularModeloEstruturalDTO(
        @NotNull(message = "O ID do modelo estrutural é obrigatório")
        UUID modeloEstruturalId
) {}