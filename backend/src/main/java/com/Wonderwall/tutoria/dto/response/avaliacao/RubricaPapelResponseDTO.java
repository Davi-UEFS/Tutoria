package com.Wonderwall.tutoria.dto.response.avaliacao;

import java.math.BigDecimal;

public record RubricaPapelResponseDTO(
        Integer nivelOrdem,
        BigDecimal percentual,
        String descricao
) {
}
