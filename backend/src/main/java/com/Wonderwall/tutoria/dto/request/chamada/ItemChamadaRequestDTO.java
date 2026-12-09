package com.Wonderwall.tutoria.dto.request.chamada;

import jakarta.validation.constraints.NotNull;
import org.jspecify.annotations.Nullable;

import java.util.UUID;

public record ItemChamadaRequestDTO(

        @NotNull(message = "O ID do aluno é obrigatório")
        UUID alunoId,

        boolean presente,

        boolean faltaJustificada,

        // É nulo se o aluno não exercer nenhum papel especial                                                                                             
        @Nullable UUID papelId,

        // Observação opcional sobre o aluno (pode ser nulo)                                                                                               
        @Nullable String observacaoIndividual

) {}
