package com.Wonderwall.tutoria.dto.request.usuario;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ConfirmacaoEmailDTO(
        @NotBlank(message = "O email não pode ser vazio")
        @Email(message = "O email deve ser válido")
        String email,

        @NotNull(message = "O código não pode ser vazio")
        @Min(value = 100000, message = "O código deve conter 6 números")
        @Max(value = 999999, message = "O código deve conter 6 números")
        Integer codigo
) {
}
