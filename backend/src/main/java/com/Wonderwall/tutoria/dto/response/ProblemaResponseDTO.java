package com.Wonderwall.tutoria.dto.response;

import java.time.LocalDate;
import java.util.UUID;

public record ProblemaResponseDTO(
        UUID id,
        String titulo,
        LocalDate dataInicio,
        LocalDate dataFim,
        Boolean ativo
) {
}
