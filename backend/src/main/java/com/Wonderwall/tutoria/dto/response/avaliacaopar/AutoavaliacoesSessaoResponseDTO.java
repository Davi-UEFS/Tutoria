package com.Wonderwall.tutoria.dto.response.avaliacaopar;

import java.util.List;
import java.util.UUID;

public record AutoavaliacoesSessaoResponseDTO(
        boolean retificavel,
        List<AvaliacaoParResponseDTO> autoavaliacoes,
        List<UUID> IdsAlunosSemAutoavaliacao
) {}
