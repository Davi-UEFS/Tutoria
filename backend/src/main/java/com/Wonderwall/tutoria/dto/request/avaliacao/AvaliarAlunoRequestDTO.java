package com.Wonderwall.tutoria.dto.request.avaliacao;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

import java.util.List;

public record AvaliarAlunoRequestDTO(
        @NotEmpty(message = "A lista de itens não pode estar vazia")
        List<@NotNull @Valid ItemAvaliacaoRequestDTO> itens,
        @Nullable Integer nivelAvaliacaoPapel
) {
}
