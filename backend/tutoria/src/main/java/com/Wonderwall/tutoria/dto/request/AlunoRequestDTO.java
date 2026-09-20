package com.Wonderwall.tutoria.dto.request;


import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record AlunoRequestDTO(
        @NotBlank(message = "O nome não pode ser vazio")
        String nome,

        @NotBlank(message = "O email não pode ser vazio")
        @Email(message = "O email deve ser válido")
        String email,

        @NotBlank(message = "A senha não pode ser vazio")
        String senha,

        @NotBlank(message = "A matrícula não pode ser vazio")
        String matricula,

        String fotoPerfilUrl
) {
}