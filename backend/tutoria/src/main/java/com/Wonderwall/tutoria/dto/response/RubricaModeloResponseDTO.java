package com.Wonderwall.tutoria.dto.response;

import java.math.BigDecimal;
import java.util.UUID;

public record RubricaModeloResponseDTO(
        UUID id,
        Integer nivelOrdem,
        String descricao,
        BigDecimal percentual
) {
}
