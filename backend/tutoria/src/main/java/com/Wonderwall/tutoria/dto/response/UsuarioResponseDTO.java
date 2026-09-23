package com.Wonderwall.tutoria.dto.response;

public record UsuarioResponseDTO(
        Long id,
        String nome,
        String email,
        String matricula,
        String fotoPerfilUrl,
        boolean ativo
) {}
