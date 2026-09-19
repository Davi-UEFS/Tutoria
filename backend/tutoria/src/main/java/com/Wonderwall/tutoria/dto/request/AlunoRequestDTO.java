package com.Wonderwall.tutoria.dto.request;


public record AlunoRequestDTO(
        String nome,
        String email,
        String senha,
        String matricula,
        String fotoPerfilUrl
) {
}