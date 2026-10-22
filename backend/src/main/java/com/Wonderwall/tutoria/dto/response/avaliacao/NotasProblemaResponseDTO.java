package com.Wonderwall.tutoria.dto.response.avaliacao;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record NotasProblemaResponseDTO(
        UUID problemaId,
        UUID alunoId,
        BigDecimal notaFinalProblema,
        String comentarioFeedback,
        LocalDateTime dataRegistro,
        List<SessaoNotaDTO> sessoes
) {
    public record SessaoNotaDTO(
            UUID sessaoId,
            String status,
            BigDecimal notaSessaoFinal
    ) {}
}