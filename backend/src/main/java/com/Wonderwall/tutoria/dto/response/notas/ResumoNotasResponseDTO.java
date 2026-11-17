package com.Wonderwall.tutoria.dto.response.notas;

import java.math.BigDecimal;

public record ResumoNotasResponseDTO(
        int totalSessoes,
        int sessoesComNotaFinal,
        BigDecimal mediaFinal,
        BigDecimal mediaTutor,
        BigDecimal mediaAuto,
        BigDecimal mediaPares,
        BigDecimal mediaTutorComPapel,
        boolean possuiAjustePapel
) {}
