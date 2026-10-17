package com.Wonderwall.tutoria.dto.request.chamada;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record RegistrarChamadaRequestDTO(
            @NotNull(message = "O ID da sessão não pode ser nulo")
            UUID sessaoId,

            // @NotEmpty(message = "A nota do tutor da sessão não pode estar vazia")
            BigDecimal notaTutorSessao,

            BigDecimal notaSessaoFinal,

            @NotEmpty(message = "A lista de chamada não pode estar vazia")
            @Valid // <-- O @Valid garante que cada item da lista também será validado
            List<ItemChamadaRequestDTO> participacoes
){}

