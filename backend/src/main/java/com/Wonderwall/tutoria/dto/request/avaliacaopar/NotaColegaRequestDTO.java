package com.Wonderwall.tutoria.dto.request.avaliacaopar;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.UUID;

public record NotaColegaRequestDTO(
        @NotNull
        UUID avaliadoId,

        @NotNull @DecimalMin("0.00") @DecimalMax("10.00") @Digits(integer = 2, fraction = 2)
        BigDecimal nota,

        @Size(max = 2000)
        String justificativa
) {}