package com.Wonderwall.tutoria.dto.response.frequencia;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

public record ItemFrequenciaResponseDTO(

        UUID sessaoId,
        UUID problemaId,
        String problemaNome,
        LocalDate sessaoData,
        LocalDateTime horarioChamada,
        boolean presente,
        boolean faltaJustificada

) {
}
