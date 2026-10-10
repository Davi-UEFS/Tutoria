package com.Wonderwall.tutoria.dto.request.usuario;

import jakarta.validation.constraints.Email;

public record AtualizacaoUsuarioDTO(

        String nome,
        @Email(message = "O email deve ser válido")
        String email,
        String senha,
        String fotoPerfilUrl,
        String matricula
) {}
