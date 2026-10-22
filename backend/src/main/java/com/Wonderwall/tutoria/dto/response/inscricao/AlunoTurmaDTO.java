package com.Wonderwall.tutoria.dto.response.inscricao;

import java.util.UUID;

public record AlunoTurmaDTO(
        UUID id,
        String nome,
        String fotoPerfilUrl,
        String matricula

        // colocar informações de papeis quando estiver pronto
) {
}
