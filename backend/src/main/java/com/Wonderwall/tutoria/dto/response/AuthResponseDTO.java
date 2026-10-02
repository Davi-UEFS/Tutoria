package com.Wonderwall.tutoria.dto.response;

public record AuthResponseDTO(
        String token,
        String nome,
        String tipo, // "professor", "aluno" ou "administrador"
        String fotoPerfilUrl
) {

}