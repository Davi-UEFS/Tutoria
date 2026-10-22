package com.Wonderwall.tutoria.dto.request.tag;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TagRequestDTO(

        @NotBlank(message = "nome da tag é obrigatório")
        @Size(max = 100, message = "o nome deve ter tamanho máximo de 100 caracteres")
        String nome
) {
}
