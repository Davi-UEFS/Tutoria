package com.Wonderwall.tutoria.dto.response.test;

import com.Wonderwall.tutoria.entity.Role;

import java.util.UUID;

public record UsuarioTestDTO(
        UUID id,
        String nome,
        String matricula,
        String email,
        String senha,
        Role tipo,
        String token
) {
}
