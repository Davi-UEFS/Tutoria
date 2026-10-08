package com.Wonderwall.tutoria.dto.response.usuario;

import java.util.UUID;

public record UsuarioResponseDTO(
        UUID id,
        String nome,
        String email,
        String matricula,
        String fotoPerfilUrl,
        boolean ativo
) {}
