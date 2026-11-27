package com.Wonderwall.tutoria.dto.response.chamada;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record ChamadaResponseDTO(
        UUID sessaoId,
        UUID turmaId,
        String nomeTurma,
        LocalDate dataPlanejada,
        OffsetDateTime horarioChamadaRealizada,
        List<ItemChamadaResponseDTO> participacoes
) {}
