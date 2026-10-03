package com.Wonderwall.tutoria.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record ModeloCadastroDTO(

        @NotBlank(message = "O nome do modelo é obrigatório")
        String nome,

        @NotBlank(message = "O código da disciplina é obrigatório")
        String codigoDisciplina,

        @NotEmpty(message = "O modelo deve possuir ao menos um critério")
        List<@Valid CriterioModeloCadastroDTO> criterios
) {
}
