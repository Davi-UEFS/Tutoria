package com.Wonderwall.tutoria.dto.response.notas;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record ItemNotaResponseDTO(
        UUID sessaoId,
        UUID problemaId,
        String problemaNome,
        LocalDate sessaoData,

        BigDecimal notaFinal,
        BigDecimal notaTutor,
        BigDecimal notaAuto,
        BigDecimal notaPares,

        BigDecimal pesoNotaTutor,
        BigDecimal pesoNotaAutoavaliacao,
        BigDecimal pesoNotaAvaliacaoPares,
        BigDecimal notaTutorComPapel,
        boolean excluirAutoavaliacao,
        boolean excluirAvaliacaoPares
) {
}
