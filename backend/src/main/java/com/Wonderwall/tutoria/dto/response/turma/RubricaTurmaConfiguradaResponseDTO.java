package com.Wonderwall.tutoria.dto.response.turma;

import com.Wonderwall.tutoria.entity.TurmaRubricaConfig;

import java.math.BigDecimal;
import java.util.UUID;

public record RubricaTurmaConfiguradaResponseDTO(
        UUID rubricaModeloId,
        Integer nivelOrdem,
        String descricaoCustomizada,
        BigDecimal percentual
) {
    public static RubricaTurmaConfiguradaResponseDTO daEntidade(TurmaRubricaConfig rubrica) {
        return new RubricaTurmaConfiguradaResponseDTO(
                rubrica.getRubricaModelo().getId(),
                rubrica.getNivelOrdem(),
                rubrica.getDescricaoCustomizada(),
                rubrica.getPercentual()
        );
    }
}
