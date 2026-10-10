package com.Wonderwall.tutoria.dto.response.usuario;

import java.util.UUID;

public record AlunoResponseDTO(
        UUID id,
        String nome,
        String email,
        String matricula,
        String fotoPerfilUrl,
        boolean ativo
) {
}
