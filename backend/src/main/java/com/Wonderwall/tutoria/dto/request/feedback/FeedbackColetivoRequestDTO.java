package com.Wonderwall.tutoria.dto.request.feedback;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FeedbackColetivoRequestDTO(
        @NotBlank(message = "O feedback coletivo não pode estar vazio.")
        @Size(max = 3000, message = "O feedback coletivo deve ter no máximo 3000 caracteres.")
        String texto
) {
}
