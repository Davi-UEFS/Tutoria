package com.Wonderwall.tutoria.dto.request;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public record ProblemaRequestDTO(
        @NotBlank(message = "Titulo obrigatório.")
        String titulo,
        LocalDate dataInicio,
        LocalDate dataFim
) {
}
