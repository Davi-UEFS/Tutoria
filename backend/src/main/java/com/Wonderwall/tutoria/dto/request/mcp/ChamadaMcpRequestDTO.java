package com.Wonderwall.tutoria.dto.request.mcp;

import com.Wonderwall.tutoria.dto.request.chamada.ItemChamadaRequestDTO;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record ChamadaMcpRequestDTO(
        @NotNull UUID sessaoId,
        @NotEmpty List<@NotNull @Valid ItemChamadaRequestDTO> participacoes
) {}
