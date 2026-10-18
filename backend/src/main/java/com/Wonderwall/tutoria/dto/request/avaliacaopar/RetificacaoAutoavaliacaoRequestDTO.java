package com.Wonderwall.tutoria.dto.request.avaliacaopar;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record RetificacaoAutoavaliacaoRequestDTO(
        @NotNull @DecimalMin("0.00") @DecimalMax("10.00") @Digits(integer = 2, fraction = 2)
        BigDecimal novaNota,

        @NotBlank @Size(max = 2000)
        String justificativa
) {}
