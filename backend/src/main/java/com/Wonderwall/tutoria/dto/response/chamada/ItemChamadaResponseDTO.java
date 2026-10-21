package com.Wonderwall.tutoria.dto.response.chamada;

import java.util.UUID;

public record ItemChamadaResponseDTO(
        UUID alunoId,
        String nome,
        String matricula,
        String fotoPerfilUrl,
        boolean presente,
        boolean faltaJustificada,
        UUID papelId,
        String papelNome,
        String observacaoIndividual,
        String feedbackIndividual
) {}
