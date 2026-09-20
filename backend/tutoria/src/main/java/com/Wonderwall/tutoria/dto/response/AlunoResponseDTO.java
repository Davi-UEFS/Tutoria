package com.Wonderwall.tutoria.dto.response;

public record AlunoResponseDTO(
        Long id,
        String nome,
        String email,
        String matricula,
        String fotoPerfilUrl,
        boolean ativo
) {
}
