package com.Wonderwall.tutoria.dto.response.notas;

import java.util.List;

public record NotasResponseDTO(
        ResumoNotasResponseDTO resumo,
        List<ItemNotaResponseDTO> historico
) {}
