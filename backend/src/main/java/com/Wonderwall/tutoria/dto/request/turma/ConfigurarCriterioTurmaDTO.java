package com.Wonderwall.tutoria.dto.request.turma;

import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ConfigurarCriterioTurmaDTO(
        @NotNull(message = "O ID do critério modelo é obrigatório")
        UUID criterioModeloId,

        @NotNull(message = "O peso do critério é obrigatório")
        BigDecimal peso,

        Boolean ehBonus,

        List<ConfigurarRubricaTurmaDTO> rubricas
) {} 