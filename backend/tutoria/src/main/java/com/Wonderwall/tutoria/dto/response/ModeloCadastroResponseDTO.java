package com.Wonderwall.tutoria.dto.response;

import java.util.List;
import java.util.UUID;

public record ModeloCadastroResponseDTO(
        UUID id,
        String nome,
        String codigoDisciplina,
        List<CriterioModeloResponseDTO> criterios,
        Integer quantidadeCriterios
) {
}
