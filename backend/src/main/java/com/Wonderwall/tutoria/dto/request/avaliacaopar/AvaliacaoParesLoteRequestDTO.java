package com.Wonderwall.tutoria.dto.request.avaliacaopar;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record AvaliacaoParesLoteRequestDTO(
        @NotEmpty(message = "A lista de avaliações não pode ser vazia")
        List<@Valid NotaColegaRequestDTO> avaliacoes
) {}
