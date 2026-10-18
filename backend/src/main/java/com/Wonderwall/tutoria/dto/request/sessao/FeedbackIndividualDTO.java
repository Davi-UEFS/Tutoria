package com.Wonderwall.tutoria.dto.request.sessao;

import jakarta.validation.constraints.NotBlank;

public record FeedbackIndividualDTO(
        @NotBlank(message = "O feedback não pode estar vazio")
        String observacaoIndividual
) {
}