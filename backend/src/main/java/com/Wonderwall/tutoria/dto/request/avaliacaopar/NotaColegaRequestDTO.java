package com.Wonderwall.tutoria.dto.request.avaliacaopar;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.UUID;

public record NotaColegaRequestDTO(
        @NotNull(message = "O ID do avaliado é obrigatório")
        UUID avaliadoId,

        @NotNull(message = "A nota é obrigatória")
        @DecimalMin(value = "0.00", message = "A nota deve ser no mínimo 0.00")
        @DecimalMax(value = "10.00", message = "A nota deve ser no máximo 10.00")
        @Digits(integer = 2, fraction = 2, message = "A nota deve ter até 2 dígitos inteiros e 2 decimais")
        BigDecimal nota,

        @Size(max = 2000, message = "A justificativa deve ter no máximo 2000 caracteres")
        String justificativa
) {}
