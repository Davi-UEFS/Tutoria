package com.Wonderwall.tutoria.dto.response.sessao;

import java.math.BigDecimal;

public record FeedbackIndividualResponseDTO(
                boolean presente,
                boolean faltaJustificada,
                BigDecimal notaSessaoFinal,
                String feedbackIndividual,
                String tutorFotoPerfilUrl) {
}
