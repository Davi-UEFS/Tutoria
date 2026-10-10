package com.Wonderwall.tutoria.dto.response.usuario;

import java.util.UUID;

public record TutorResponseDTO(

        UUID id,
        String nome,
        String matricula,
        String email,
        String senha,
        boolean ativo
) {}
