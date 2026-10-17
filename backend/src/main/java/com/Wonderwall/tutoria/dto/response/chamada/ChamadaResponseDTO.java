package com.Wonderwall.tutoria.dto.response.chamada;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ChamadaResponseDTO(
        UUID sessaoId,
        UUID turmaId,
        String nomeTurma,
        LocalDate dataPlanejada,
        LocalDateTime horarioChamadaRealizada,
        List<ItemChamadaResponseDTO> participacoes
) {}
