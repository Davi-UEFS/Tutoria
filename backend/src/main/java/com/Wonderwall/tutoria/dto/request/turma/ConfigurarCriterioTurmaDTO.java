package com.Wonderwall.tutoria.dto.request.turma;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.Valid;
import org.jspecify.annotations.Nullable;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ConfigurarCriterioTurmaDTO(
        @NotNull(message = "O ID do critério modelo é obrigatório")
        UUID criterioModeloId,

        @NotNull(message = "O peso do critério é obrigatório")
        @DecimalMin(value = "0.00", message = "O peso não pode ser negativo")
        @DecimalMax(value = "100.00", message = "O peso não pode ser maior que 100%")
        BigDecimal peso,

        @Nullable Boolean ehBonus,

        @Nullable List<@Valid ConfigurarRubricaTurmaDTO> rubricas
) {} 
