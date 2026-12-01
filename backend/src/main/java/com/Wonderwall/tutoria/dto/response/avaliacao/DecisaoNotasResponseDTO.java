package com.Wonderwall.tutoria.dto.response.avaliacao;

import java.math.BigDecimal;
import java.util.UUID;

public record DecisaoNotasResponseDTO(UUID alunoId, boolean excluirAutoavaliacao,
        boolean excluirAvaliacaoPares, BigDecimal notaTutor, BigDecimal notaAutoavaliacao,
        BigDecimal notaAvaliacaoPares, BigDecimal notaSessaoFinal, String papelNome,
        BigDecimal bonusPapelMaximo, Integer nivelAvaliacaoPapel, BigDecimal bonusPapel,
        BigDecimal notaTutorBase, String justificativaAutoavaliacao) {}
