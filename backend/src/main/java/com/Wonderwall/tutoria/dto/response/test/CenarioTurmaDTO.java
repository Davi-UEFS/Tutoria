package com.Wonderwall.tutoria.dto.response.test;

import java.util.List;
import java.util.UUID;

public record CenarioTurmaDTO(
        UUID turmaId,
        String turmaNome,
        String codigoConvite,
        UUID modeloId,
        List<UUID> problemaIds,
        List<UUID> sessaoIds
) {}
