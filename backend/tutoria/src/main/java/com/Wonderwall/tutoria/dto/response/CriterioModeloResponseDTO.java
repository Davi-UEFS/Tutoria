package com.Wonderwall.tutoria.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record CriterioModeloResponseDTO(
        UUID id,
        String nome,
        BigDecimal pesoPadrao,
        String descricao,
        Integer ordem,
        List<RubricaModeloResponseDTO> rubricas
) {
}
