package com.Wonderwall.tutoria.dto.request.inscricao;

import jakarta.validation.constraints.NotBlank;

public record InscricaoDTO(

        @NotBlank
        String codigoConvite

) {


}
