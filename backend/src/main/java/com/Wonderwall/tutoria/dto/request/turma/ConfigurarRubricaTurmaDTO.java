package com.Wonderwall.tutoria.dto.request.turma;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public record ConfigurarRubricaTurmaDTO(
        UUID rubricaModeloId,

        @NotNull(message = "A ordem do nível é obrigatória")
        Integer nivelOrdem,

        @NotBlank(message = "A descrição customizada não pode ser vazia")
        String descricaoCustomizada,

        @NotNull(message = "O percentual é obrigatório")
        BigDecimal percentual
) {}