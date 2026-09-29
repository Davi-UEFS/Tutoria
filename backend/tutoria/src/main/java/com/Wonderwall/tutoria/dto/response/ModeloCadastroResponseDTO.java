package com.Wonderwall.tutoria.dto.response;

import java.util.List;

public record ModeloCadastroResponseDTO(
        String codigoDisciplina,
        List<CriterioModeloResponseDTO> criterios
) {
}
