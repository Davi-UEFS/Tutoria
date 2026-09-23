package com.Wonderwall.tutoria.dto.response;

import java.util.UUID;

public record TutorResponseDTO(

        UUID id,
        String nome,
        String matricula,
        String email,
        String senha, // para testes
        boolean ativo
) {}
