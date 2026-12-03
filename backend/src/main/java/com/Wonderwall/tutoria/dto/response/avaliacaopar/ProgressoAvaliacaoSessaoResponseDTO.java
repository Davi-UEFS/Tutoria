package com.Wonderwall.tutoria.dto.response.avaliacaopar;

import java.util.List;
import java.util.UUID;

public record ProgressoAvaliacaoSessaoResponseDTO(
        boolean autoavaliacaoHabilitada,
        boolean autoavaliacaoAberta,
        boolean avaliacaoParesHabilitada,
        boolean avaliacaoParesAberta,
        List<Aluno> alunos
) {
    public record Aluno(
            UUID alunoId,
            boolean autoavaliacaoEnviada,
            int avaliacoesParesEnviadas,
            int totalAvaliacoesPares
    ) {}
}
