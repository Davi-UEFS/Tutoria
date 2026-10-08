package com.Wonderwall.tutoria.dto.request.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record NovaSenhaDTO(
        @NotBlank @Email String email,

        @NotNull Integer codigo,

        @NotBlank
        @Size(min = 6, message = "Senha deve conter no mínimo 6 caracteres!")
        String novaSenha
) {}