package com.Wonderwall.tutoria.dto.request;


import com.Wonderwall.tutoria.entity.Role;

import java.time.LocalDateTime;

public record AlunoDTO(
        String nome,
        String email,
        String senha,
        String matricula,
        String fotoPerfilUrl
) {
}