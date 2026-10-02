package com.Wonderwall.tutoria.dto.request;

import jakarta.validation.constraints.NotBlank;

public record RubricaModeloCadastroDTO(

        @NotBlank(message = "A descrição da rubrica de 0% é obrigatória")
        String p0,

        @NotBlank(message = "A descrição da rubrica de 25% é obrigatória")
        String p25,

        @NotBlank(message = "A descrição da rubrica de 50% é obrigatória")
        String p50,

        @NotBlank(message = "A descrição da rubrica de 75% é obrigatória")
        String p75,

        @NotBlank(message = "A descrição da rubrica de 100% é obrigatória")
        String p100
) {
}
