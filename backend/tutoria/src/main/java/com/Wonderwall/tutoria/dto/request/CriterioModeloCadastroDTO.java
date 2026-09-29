package com.Wonderwall.tutoria.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record CriterioModeloCadastroDTO(

        String id,

        @NotBlank(message = "O nome do critério é obrigatório")
        String nome,

        @NotNull(message = "O peso padrão é obrigatório")
        @DecimalMin(value = "0.00", message = "O peso padrão deve ser no mínimo 0")
        @DecimalMax(value = "100.00", message = "O peso padrão deve ser no máximo 100")
        BigDecimal pesoPadrao,

        @NotBlank(message = "A descrição do critério é obrigatória")
        String descricao,

        @NotNull(message = "A rubrica é obrigatória")
        @Valid
        RubricaModeloCadastroDTO rubrica
) {
}
