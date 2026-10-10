package com.Wonderwall.tutoria.dto.request.usuario;

public record AtualizacaoAlunoDTO(
        String nome,
        String email,
        String senha,
        String fotoPerfilUrl,
        String matricula
) {
}
