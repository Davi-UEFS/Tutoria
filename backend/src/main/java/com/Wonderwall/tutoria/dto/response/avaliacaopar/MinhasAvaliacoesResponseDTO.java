package com.Wonderwall.tutoria.dto.response.avaliacaopar;

import java.util.List;
import java.util.UUID;

public record MinhasAvaliacoesResponseDTO(
        boolean autoavaliacaoEditavel,
        boolean paresEditavel,
        AvaliacaoParResponseDTO autoavaliacao,
        List<AvaliacaoParResponseDTO> avaliacoesColegas,
        List<UUID> colegasPendentes
) {}
