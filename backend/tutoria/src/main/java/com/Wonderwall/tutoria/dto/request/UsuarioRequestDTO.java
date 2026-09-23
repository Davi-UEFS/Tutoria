package com.Wonderwall.tutoria.dto.request;

public record UsuarioRequestDTO(

        String nome,
        String email,
        String senha,
        String fotoPerfilUrl,
        String matricula
) {}
