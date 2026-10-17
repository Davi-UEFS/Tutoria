package com.Wonderwall.tutoria.dto.response.papel;

import java.math.BigDecimal;
import java.util.UUID;

public record PapelResponseDTO(
        UUID id,
        String nome,
        BigDecimal notaFixa
) {}
