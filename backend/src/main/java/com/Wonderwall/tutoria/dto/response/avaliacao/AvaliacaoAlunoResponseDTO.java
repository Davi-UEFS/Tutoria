package com.Wonderwall.tutoria.dto.response.avaliacao;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record AvaliacaoAlunoResponseDTO(
        UUID sessaoId,
        UUID alunoId,
        Boolean presente,
        List<ItemAvaliacaoResponseDTO> itens,
        BigDecimal notaTutorSessao, // só rubricas
        String papelNome,
        BigDecimal notaFixaPapel,
        BigDecimal notaComPapel,
        BigDecimal notaSessaoFinal,
        BigDecimal bonusPapelMaximo,
        Integer nivelAvaliacaoPapel,
        BigDecimal percentualAvaliacaoPapel,
        String descricaoAvaliacaoPapel,
        BigDecimal bonusPapel,
        List<RubricaPapelResponseDTO> rubricasPapel
) {
}
