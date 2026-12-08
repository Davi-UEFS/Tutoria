package com.Wonderwall.tutoria.dto.request.turma;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;
import java.math.BigDecimal;
import java.util.UUID;

public record ConfigurarRubricaTurmaDTO(
        UUID rubricaModeloId,

        @NotNull(message = "A ordem do nível é obrigatória")
        Integer nivelOrdem,

        @NotBlank(message = "A descrição customizada não pode ser vazia")
        String descricaoCustomizada,

        @Nullable BigDecimal percentual
) {}
