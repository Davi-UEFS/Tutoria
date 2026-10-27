package com.Wonderwall.tutoria.dto.response.feedback;

import java.time.LocalDateTime;

public record FeedbackColetivoResponseDTO(
        boolean todasSessoesConcluidas,
        String texto,
        LocalDateTime dataRegistro
) {
}
