package com.Wonderwall.tutoria.dto.request.inscricao;

import jakarta.validation.constraints.NotBlank;

public record InscricaoDTO(

        @NotBlank(message = "O código não pode ser vazio")
        String codigoConvite

) {


}
