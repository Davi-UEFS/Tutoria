package com.Wonderwall.tutoria.dto.request.avaliacao;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record AtualizarPesosRubricasSessaoRequestDTO(
        @NotEmpty List<@Valid ItemPesoRubricaDTO> criterios
) {
    public record ItemPesoRubricaDTO(
            @NotNull UUID criterioModeloId,
            @NotNull BigDecimal peso
    ) {}
}
