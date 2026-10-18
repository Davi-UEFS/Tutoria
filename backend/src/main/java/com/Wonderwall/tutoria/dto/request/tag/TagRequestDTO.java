package com.Wonderwall.tutoria.dto.request.tag;

import jakarta.validation.constraints.NotBlank;

public record TagRequestDTO(

        @NotBlank(message = "nome da tag é obrigatório")
        String nome
) {
}
