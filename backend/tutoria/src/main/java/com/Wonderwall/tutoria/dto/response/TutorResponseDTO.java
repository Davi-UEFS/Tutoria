package com.Wonderwall.tutoria.dto.response;

public record TutorResponseDTO(

        Long id,
        String nome,
        String matricula,
        String email,
        boolean ativo
) {}
