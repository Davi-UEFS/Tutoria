package com.Wonderwall.tutoria.dto.request.sessao;

import com.Wonderwall.tutoria.entity.StatusSessao;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.UUID;

public record ListarSessaoDTO (

        @NotNull(message = "O ID do problema não pode ser nulo")
        UUID problema,

        UUID sessao,

        LocalDate data,

        StatusSessao status
){
}
