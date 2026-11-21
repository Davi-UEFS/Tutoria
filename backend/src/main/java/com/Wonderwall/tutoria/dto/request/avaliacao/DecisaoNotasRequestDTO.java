package com.Wonderwall.tutoria.dto.request.avaliacao;

import jakarta.validation.constraints.NotNull;

public record DecisaoNotasRequestDTO(
        @NotNull Boolean excluirAutoavaliacao,
        @NotNull Boolean excluirAvaliacaoPares) {}
